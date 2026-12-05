import { getFirstPageError, waitMilliseconds } from "./cdp-connection.ts";
import { executeExpression, waitForTwoFrames } from "./cdp-evaluate.ts";

function getNoResponse() {
    return null;
}

function getPageFactsExpression() {
    // A script with no reply yet has no resource entry, so it shows no status and no length.
    return `JSON.stringify({
    url: location.href,
    readyState: document.readyState,
    scripts: Array.from(document.scripts, (script) => {
        const entry = performance.getEntriesByName(script.src)[0];
        return { src: script.src, status: entry?.responseStatus, length: entry?.decodedBodySize };
    }),
})`;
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
    const pageFacts = await executeExpression<string>(getPageFactsExpression());
    throw new Error(`${name} was not defined within ${timeoutMs}ms\npage: ${pageFacts}\nfirst page error: ${getFirstPageError()}`);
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
