interface PendingSend {
    method: string;
    resolve: (result: unknown) => void;
    reject: (error: Error) => void;
}

export interface PageConnection {
    socket: WebSocket;
    pending: Map<number, PendingSend>;
    nextId: number;
}

export async function openSocket(url: string): Promise<WebSocket> {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
        socket.addEventListener("open", resolve, { once: true });
        socket.addEventListener("error", reject, { once: true });
    });
    return socket;
}

export function receivePendingSend(pending: Map<number, PendingSend>, event: MessageEvent) {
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
export function sendToPage<Result = unknown>(connection: PageConnection, method: string, params: Record<string, unknown> = {}) {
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
export async function executeInPage(connection: PageConnection, expression: string) {
    const { result, exceptionDetails } = await sendToPage<{ result: { value: string }; exceptionDetails?: { text: string; exception?: { description?: string } } }>(connection, "Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails)
        throw new Error(`page expression failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}\nexpression: ${expression}`);
    return result.value;
}
