import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { SERVER_PORT } from "../../browserHarness.ts";
import { executeExpression, send, waitForExpression, waitMilliseconds } from "../../cdp.ts";
import { type PageConnection, openSocket,receivePendingSend, sendToPage, executeInPage } from "./tabOwnFileHelpersConnection.ts";

function getCdpPort(): number {
    return Number(process.env.SHARED_CDP_PORT);
}

function getSharedDiagramsDir(): string {
    return process.env.SHARED_DIAGRAMS_DIR!;
}

export interface SecondPage {
    evaluate: (expression: string) => Promise<string>;
    close: () => Promise<void>;
}

interface PageTarget {
    id: string;
    webSocketDebuggerUrl: string;
}

// A failed assertion must not leave a tab connection open, or the test process never exits.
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
    // A new window, not a new tab: a new tab hides the first page, and Chrome stops the frames of a hidden page.
    const { targetId } = await send<{ targetId: string }>("Target.createTarget", { url: "about:blank", newWindow: true });
    return { id: targetId, webSocketDebuggerUrl: `ws://localhost:${getCdpPort()}/devtools/page/${targetId}` };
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
    await waitForExpression("!window.isBeforeReload && typeof loadDiagram === 'function' && state.watcher?.readyState === 1");
}

// The server accepts only paths from the Open dialog or the last-opened file; this seeds the second source.
export async function setServerLastOpenedPath(path: string, runBeforeRequest: () => Promise<unknown> = async () => {}) {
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
