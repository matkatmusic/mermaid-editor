// import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { writeFileSync } from "node:fs";
// import { basename, join } from "node:path";
import { join } from "node:path";
// import { computeHashPort, registerBrowserHooks, SERVER_PORT } from "./browser-harness.ts";
// import { executeExpression, send, waitForFunction, waitMilliseconds } from "../../cdp.ts";
// import { executeAndWaitForRender, executeExpression, send, waitForExpression, waitForFunction, waitMilliseconds } from "../../cdp.ts";
import { SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitMilliseconds } from "../../cdp.ts";

// const CDP_PORT = Number(process.env.SHARED_CDP_PORT) || Number(process.env.CDP_PORT) || computeHashPort(basename(import.meta.url), 30000, 10000);
// const CDP_PORT = Number(process.env.SHARED_CDP_PORT);
// const SHARED_DIAGRAMS_DIR = process.env.SHARED_DIAGRAMS_DIR!;
function getCdpPort(): number {
    return Number(process.env.SHARED_CDP_PORT);
}

function getSharedDiagramsDir(): string {
    return process.env.SHARED_DIAGRAMS_DIR!;
}

export interface SecondPage {
    // evaluate: (expression: string) => Promise<any>;
    evaluate: (expression: string) => Promise<string>;
    close: () => Promise<void>;
}

interface PendingSend {
    method: string;
    resolve: (result: unknown) => void;
    reject: (error: Error) => void;
}

interface PageConnection {
    socket: WebSocket;
    pending: Map<number, PendingSend>;
    nextId: number;
}

interface PageTarget {
    id: string;
    webSocketDebuggerUrl: string;
}

// A failed assertion must not leave a tab connection open, or the test process never exits.
// const openedPages: SecondPage[] = [];
class OpenedSecondPages {
    private static instance: OpenedSecondPages | undefined = undefined;
    public pages: SecondPage[] = [];

    private constructor() {}

    public static getInstance(): OpenedSecondPages {
        OpenedSecondPages.instance ??= new OpenedSecondPages();
        return OpenedSecondPages.instance;
    }
}

async function createSecondPageTarget(): Promise<PageTarget> {
    // const target = await (await fetch(`http://localhost:${CDP_PORT}/json/new?about:blank`, { method: "PUT" })).json();
    // const target = await (await fetch(`http://localhost:${CDP_PORT}/json/new?about:blank`, { method: "PUT" })).json() as { id: string; webSocketDebuggerUrl: string };
    // A new window, not a new tab: a new tab hides the first page, and Chrome stops the frames of a hidden page.
    const { targetId } = await send<{ targetId: string }>("Target.createTarget", { url: "about:blank", newWindow: true });
    return { id: targetId, webSocketDebuggerUrl: `ws://localhost:${getCdpPort()}/devtools/page/${targetId}` };
}

async function openSocket(url: string): Promise<WebSocket> {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
        socket.addEventListener("open", resolve, { once: true });
        socket.addEventListener("error", reject, { once: true });
    });
    return socket;
}

function receivePendingSend(pending: Map<number, PendingSend>, event: MessageEvent) {
    // const message = JSON.parse(event.data as string);
    // const message = JSON.parse(event.data as string) as { id: number; result: unknown };
    const message = JSON.parse(event.data as string) as { id: number; result: unknown; error?: { message: string } };
    const isPending = pending.has(message.id);
    if (!isPending)
        return;
    // pending.get(message.id)!(message.result);
    const sent = pending.get(message.id)!;
    pending.delete(message.id);
    if (message.error)
        sent.reject(new Error(`CDP ${sent.method} failed: ${message.error.message}`));
    else
        sent.resolve(message.result);
}

function reportUnansweredSend(pending: Map<number, PendingSend>, id: number, method: string, reject: (error: Error) => void) {
    const wasPending = pending.delete(id);
    if (wasPending)
        reject(new Error(`CDP ${method} got no reply within 15000ms`));
}

// A tab that never answers (a native dialog blocks it) must fail the call, not wait forever.
// const sendToPage = (method: string, params: Record<string, unknown> = {}) => new Promise<any>((resolve, reject) => {
function sendToPage<Result = unknown>(connection: PageConnection, method: string, params: Record<string, unknown> = {}) {
    return new Promise<Result>((resolve, reject) => {
        const id = connection.nextId++;
        // pending.set(id, resolve);
        // pending.set(id, resolve as (result: unknown) => void);
        connection.pending.set(id, { method, resolve: resolve as (result: unknown) => void, reject });
        setTimeout(reportUnansweredSend, 15000, connection.pending, id, method, reject).unref();
        connection.socket.send(JSON.stringify({ id, method, params }));
    });
}

// const evaluate = async (expression: string) => (await sendToPage("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
// const evaluate = async (expression: string) => (await sendToPage<{ result: { value: string } }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
async function executeInPage(connection: PageConnection, expression: string) {
    const { result, exceptionDetails } = await sendToPage<{ result: { value: string }; exceptionDetails?: { text: string; exception?: { description?: string } } }>(connection, "Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails)
        throw new Error(`page expression failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}\nexpression: ${expression}`);
    return result.value;
}

async function closePage(socket: WebSocket, targetId: string) {
    socket.close();
    await fetch(`http://localhost:${getCdpPort()}/json/close/${targetId}`, { signal: AbortSignal.timeout(5000) });
}

async function initSecondPage(connection: PageConnection) {
    await sendToPage(connection, "Page.enable");
    await sendToPage(connection, "Runtime.enable");
    await sendToPage(connection, "Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await sendToPage(connection, "Page.navigate", { url: `http://localhost:${SERVER_PORT}` });
}

async function waitForLoadDiagramFunction(evaluate: (expression: string) => Promise<string>) {
    for (let i = 0; i < 100; i++) {
        const loadDiagramType = await evaluate("typeof loadDiagram");
        const isLoadDiagramReady = loadDiagramType === "function";
        if (isLoadDiagramReady)
            break;
        await waitMilliseconds(50);
    }
}

// A second browser tab on the same Chrome, with its own CDP connection.
export async function openSecondPage(): Promise<SecondPage> {
    const target = await createSecondPageTarget();
    const socket = await openSocket(target.webSocketDebuggerUrl);
    const connection: PageConnection = { socket, pending: new Map(), nextId: 1 };
    socket.addEventListener("message", receivePendingSend.bind(null, connection.pending));
    const evaluate = executeInPage.bind(null, connection);
    const page = { evaluate, close: closePage.bind(null, socket, target.id) };
    // Registered before any await that can hang: an open socket keeps the test process alive after the tests end.
    OpenedSecondPages.getInstance().pages.push(page);
    await initSecondPage(connection);
    await waitForLoadDiagramFunction(evaluate);
    // await waitMilliseconds(800);
    await waitForExpression('state.watcher !== null', 5000, evaluate); // evaluate is the second page's own function
    return page;
}

export async function closeOpenedSecondPages() {
    const openedSecondPages = OpenedSecondPages.getInstance();
    for (const page of openedSecondPages.pages.splice(0))
        await page.close();
}

export async function refreshFirstPage() {
    // The mark is gone on the new page, so the wait cannot pass on the old page.
    await executeExpression("window.isBeforeReload = true");
    await send("Page.reload");
    // await waitMilliseconds(300);
    // await waitForFunction("loadDiagram");
    // await waitMilliseconds(1000);
    await waitForExpression("!window.isBeforeReload && typeof loadDiagram === 'function' && state.watcher?.readyState === 1");
}

// The server accepts only paths from the Open dialog or the last-opened file; this seeds the second source.
export async function setServerLastOpenedPath(path: string, runBeforeRequest: () => Promise<unknown> = async () => {}) {
    // writeFileSync(join(SHARED_DIAGRAMS_DIR, ".last-opened.json"), JSON.stringify({ path }));
    // await fetch(`http://localhost:${SERVER_PORT}/api/last-opened`);
    // A page's GET of a named diagram writes the same file, so seed again until the server answers with this path.
    for (let attempt = 0; attempt < 20; attempt++) {
        writeFileSync(join(getSharedDiagramsDir(), ".last-opened.json"), JSON.stringify({ path }));
        await runBeforeRequest();
        const lastOpened = await (await fetch(`http://localhost:${SERVER_PORT}/api/last-opened`)).json() as { path?: string };
        if (lastOpened.path === path)
            return;
    }
    throw new Error(`the server did not answer with the seeded path ${path} in 20 attempts`);
}

export function createDiagramFile(directory: string, fileName: string, nodeId: string) {
    const path = join(directory, fileName);
    writeFileSync(path, `flowchart TD\n  ${nodeId}["${nodeId}"]\n`);
    return path;
}
