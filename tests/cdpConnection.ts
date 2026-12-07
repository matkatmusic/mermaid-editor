// const pending = new Map<number, (value: any) => void>();
// const pending = new Map<number, (value: unknown) => void>();
interface PendingSend {
    method: string;
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
}

export interface PageException {
    exceptionDetails?: { text: string; exception?: { description?: string } };
}

interface PageEvent {
    method?: string;
    // params?: { exceptionDetails?: { text: string; exception?: { description?: string } } };
    params?: PageException;
}

class CdpConnection {
    private static instance: CdpConnection | undefined = undefined;
    public ws: WebSocket | undefined = undefined;
    public targetId = "";
    public nextId = 1;
    public pending = new Map<number, PendingSend>();
    public firstPageError: string | undefined = undefined;

    private constructor() {}

    public static getInstance(): CdpConnection {
        CdpConnection.instance ??= new CdpConnection();
        return CdpConnection.instance;
    }
}

function reportUnansweredSend(id: number, method: string, reject: (error: Error) => void) {
    const stillPending = CdpConnection.getInstance().pending.delete(id);
    if (stillPending)
        reject(new Error(`CDP ${method} got no reply within 15000ms`));
}

// export function send(method: string, params: Record<string, unknown> = {}) {
export function send<Result = unknown>(method: string, params: Record<string, unknown> = {}) {
    // return new Promise<any>((resolve, reject) => {
    return new Promise<Result>((resolve, reject) => {
        const connection = CdpConnection.getInstance();
        const id = connection.nextId++;
        // pending.set(id, resolve);
        // pending.set(id, resolve as (value: unknown) => void);
        connection.pending.set(id, { method, resolve: resolve as (value: unknown) => void, reject });
        setTimeout(reportUnansweredSend, 15000, id, method, reject).unref();
        connection.ws!.send(JSON.stringify({ id, method, params }));
    });
}

export function waitMilliseconds(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getFirstPageError() {
    return CdpConnection.getInstance().firstPageError;
}

function storePageEvent(event: PageEvent) {
    const connection = CdpConnection.getInstance();
    // A new page starts with no error.
    if (event.method === "Runtime.executionContextsCleared")
        connection.firstPageError = undefined;
    if (event.method === "Runtime.exceptionThrown") {
        const details = event.params!.exceptionDetails!;
        connection.firstPageError ??= details.exception?.description ?? details.text;
    }
}

interface CdpMessage extends PageEvent {
    id: number;
    result: unknown;
    error?: { message: string };
}

function applyAnswerToPendingSend(message: CdpMessage) {
    const connection = CdpConnection.getInstance();
    // pending.get(message.id)!(message.result);
    const sent = connection.pending.get(message.id)!;
    connection.pending.delete(message.id);
    if (message.error)
        sent.reject(new Error(`CDP ${sent.method} failed: ${message.error.message}`));
    else
        sent.resolve(message.result);
}

function receiveMessage(event: MessageEvent) {
    const connection = CdpConnection.getInstance();
    // const message = JSON.parse(event.data as string);
    // const message = JSON.parse(event.data as string) as { id: number; result: unknown };
    // const message = JSON.parse(event.data as string) as { id: number; result: unknown } & PageEvent;
    const message = JSON.parse(event.data as string) as CdpMessage;
    storePageEvent(message);
    const hasId = !!message.id;
    const isPending = connection.pending.has(message.id);
    const isAnswer = hasId && isPending;
    if (isAnswer)
        applyAnswerToPendingSend(message);
}

export async function openCdp(cdpPort: number) {
    const connection = CdpConnection.getInstance();
    const targetResponse = await fetch(`http://localhost:${cdpPort}/json/new?about:blank`, { method: "PUT" });
    // const target = await targetResponse.json();
    const target = await targetResponse.json() as { id: string; webSocketDebuggerUrl: string };
    connection.targetId = target.id;
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    connection.ws = ws;
    await new Promise((resolve, reject) => {
        ws.addEventListener("open", resolve, { once: true });
        ws.addEventListener("error", reject, { once: true });
    });
    ws.addEventListener("message", receiveMessage);
}

export async function closeCdpPage(cdpPort: number) {
    const targetId = CdpConnection.getInstance().targetId;
    await fetch(`http://localhost:${cdpPort}/json/close/${targetId}`);
    // Chrome replies before the tab is gone, and a live tab still reads its watched file from the server.
    while ((await (await fetch(`http://localhost:${cdpPort}/json/list`)).text()).includes(targetId))
        await waitMilliseconds(20);
}

export function closeCdp() {
    CdpConnection.getInstance().ws?.close();
}
