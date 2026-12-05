import { send, type PageException } from "./cdp-connection.ts";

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

export async function waitForEditorAction() {
    const reply = await send<{ exceptionDetails?: { exception?: { description?: string } } }>("Runtime.evaluate", { expression: "window.editorActionPromise", awaitPromise: true, returnByValue: true });
    if (reply.exceptionDetails)
        throw new Error(`editor action failed: ${reply.exceptionDetails.exception?.description}`);
}

export async function waitForTwoFrames() {
    await executeExpression("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
}
