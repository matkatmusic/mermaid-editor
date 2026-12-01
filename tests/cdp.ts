let ws: WebSocket;
let targetId: string;
let nextId = 1;
// const pending = new Map<number, (value: any) => void>();
// const pending = new Map<number, (value: unknown) => void>();
interface PendingSend {
    method: string;
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
}

const pending = new Map<number, PendingSend>();

function reportUnansweredSend(id: number, method: string, reject: (error: Error) => void) {
  const stillPending = pending.delete(id);
  if (stillPending)
    reject(new Error(`CDP ${method} got no reply within 15000ms`));
}

// export function send(method: string, params: Record<string, unknown> = {}) {
export function send<Result = unknown>(method: string, params: Record<string, unknown> = {}) {
  // return new Promise<any>((resolve, reject) => {
  return new Promise<Result>((resolve, reject) => {
    const id = nextId++;
    // pending.set(id, resolve);
    // pending.set(id, resolve as (value: unknown) => void);
    pending.set(id, { method, resolve: resolve as (value: unknown) => void, reject });
    setTimeout(reportUnansweredSend, 15000, id, method, reject).unref();
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function getNoResponse() {
  return null;
}

export async function waitForPort(port: number, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const response = await fetch(`http://localhost:${port}`).catch(getNoResponse);
    if (response)
      return;
    await waitMilliseconds(100);
  }
  throw new Error(`port ${port} did not open within ${timeoutMs}ms`);
}

// export async function executeExpression(expression: string) {
export async function executeExpression<Value = unknown>(expression: string): Promise<Value> {
  // const { result } = await send("Runtime.evaluate", {
  // const { result } = await send<{ result: { value: Value } }>("Runtime.evaluate", {
  const { result, exceptionDetails } = await send<{ result: { value: Value } } & PageException>("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails)
    throw new Error(`page expression failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}\nexpression: ${expression}`);
  return result.value;
}

// Re-renders from the current page state and waits for it, so any earlier unfinished render is superseded.
export async function waitForRender() {
  await executeExpression("render()");
}

export function waitMilliseconds(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitForFunction(name: string, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const typeName = await executeExpression(`typeof ${name}`);
    const isFunction = typeName === "function";
    if (isFunction)
      return;
    await waitMilliseconds(50);
  }
  // throw new Error(`${name} was not defined within ${timeoutMs}ms`);
  const pageFacts = await executeExpression<string>(PAGE_FACTS_EXPRESSION);
  throw new Error(`${name} was not defined within ${timeoutMs}ms\npage: ${pageFacts}\nfirst page error: ${firstPageError}`);
}

// A script with no reply yet has no resource entry, so it shows no status and no length.
const PAGE_FACTS_EXPRESSION = `JSON.stringify({
    url: location.href,
    readyState: document.readyState,
    scripts: Array.from(document.scripts, (script) => {
        const entry = performance.getEntriesByName(script.src)[0];
        return { src: script.src, status: entry?.responseStatus, length: entry?.decodedBodySize };
    }),
})`;

let firstPageError: string | undefined;

interface PageException {
    exceptionDetails?: { text: string; exception?: { description?: string } };
}

interface PageEvent {
    method?: string;
    // params?: { exceptionDetails?: { text: string; exception?: { description?: string } } };
    params?: PageException;
}

function recordPageEvent(event: PageEvent) {
    // A new page starts with no error.
    if (event.method === "Runtime.executionContextsCleared")
        firstPageError = undefined;
    if (event.method === "Runtime.exceptionThrown") {
        const details = event.params!.exceptionDetails!;
        firstPageError ??= details.exception?.description ?? details.text;
    }
}

export async function waitForExpression(expression: string, timeoutMs = 5000, evaluate: (expression: string) => Promise<unknown> = executeExpression) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        const value = await evaluate(expression);
        if (value)
            return;
        await waitMilliseconds(20);
    }
    throw new Error(`${expression} did not become true within ${timeoutMs}ms`);
}

export async function executeAndWaitForRender(action: () => Promise<unknown>, timeoutMs = 5000) {
    const renderIdBefore = await executeExpression("state.renderId");
    await action();
    // await waitForExpression(`state.renderId > ${renderIdBefore} && document.querySelector('#diagram svg')?.id === 'diagram-' + (state.renderId - 1)`, timeoutMs);
    await waitForExpression(`state.renderId > ${renderIdBefore} && document.getElementById('diagram').dataset.renderId === String(state.renderId - 1)`, timeoutMs);
}

export async function executeAndWaitForScrollEnd(selector: string, action: () => Promise<unknown>, timeoutMs = 5000) {
    // The scrollend of an earlier scroll comes with a later frame, and it must not end this wait.
    await waitForTwoFrames();
    await executeExpression(`window.hasScrollEnded = false; document.querySelector(${JSON.stringify(selector)}).addEventListener('scrollend', () => { window.hasScrollEnded = true; }, { once: true })`);
    await action();
    await waitForExpression("window.hasScrollEnded", timeoutMs);
}

export async function waitForEditorAction() {
    const reply = await send<{ exceptionDetails?: { exception?: { description?: string } } }>("Runtime.evaluate", { expression: "window.editorActionPromise", awaitPromise: true, returnByValue: true });
    if (reply.exceptionDetails)
        throw new Error(`editor action failed: ${reply.exceptionDetails.exception?.description}`);
}

export async function waitForTwoFrames() {
    await executeExpression("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
}

function receiveMessage(event: MessageEvent) {
  // const message = JSON.parse(event.data as string);
  // const message = JSON.parse(event.data as string) as { id: number; result: unknown };
  // const message = JSON.parse(event.data as string) as { id: number; result: unknown } & PageEvent;
  const message = JSON.parse(event.data as string) as { id: number; result: unknown; error?: { message: string } } & PageEvent;
  recordPageEvent(message);
  const hasId = !!message.id;
  const isPending = pending.has(message.id);
  const isAnswer = hasId && isPending;
  if (isAnswer) {
    // pending.get(message.id)!(message.result);
    const sent = pending.get(message.id)!;
    pending.delete(message.id);
    if (message.error)
      sent.reject(new Error(`CDP ${sent.method} failed: ${message.error.message}`));
    else
      sent.resolve(message.result);
  }
}

export async function openCdp(cdpPort: number) {
  const targetResponse = await fetch(`http://localhost:${cdpPort}/json/new?about:blank`, { method: "PUT" });
  // const target = await targetResponse.json();
  const target = await targetResponse.json() as { id: string; webSocketDebuggerUrl: string };
  targetId = target.id;
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  ws.addEventListener("message", receiveMessage);
}

export async function closeCdpPage(cdpPort: number) {
  await fetch(`http://localhost:${cdpPort}/json/close/${targetId}`);
  // Chrome replies before the tab is gone, and a live tab still reads its watched file from the server.
  while ((await (await fetch(`http://localhost:${cdpPort}/json/list`)).text()).includes(targetId))
    await waitMilliseconds(20);
}

export function closeCdp() {
  ws?.close();
}
