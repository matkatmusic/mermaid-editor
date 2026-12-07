import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { getFirstPageError, send, waitMilliseconds } from "./cdpConnection.ts";

async function assertSendResolvesWithTheResultOfTheCommand() {
    // Step: Chrome answers a known command, so the call gives the result of that command.
    const reply = await send<{ result: { value: number } }>("Runtime.evaluate", { expression: "1 + 2", returnByValue: true });
    assert.equal(reply.result.value, 3);
}

async function assertGetFirstPageErrorKeepsTheFirstErrorOfThePage() {
    // Step: the page throws two errors after the call returns, so only the first one is kept.
    await send("Runtime.evaluate", { expression: "setTimeout(() => { throw new Error('first fault'); }, 0); setTimeout(() => { throw new Error('second fault'); }, 20);" });
    while (getFirstPageError() === undefined)
        await waitMilliseconds(20);
    await waitMilliseconds(100);
    assert.match(getFirstPageError()!, /first fault/);
    assert.doesNotMatch(getFirstPageError()!, /second fault/);
}

function registerConnectionTests() {
    registerBrowserHooks(import.meta.url);
    test("test_send_resolves_with_the_result_of_the_command", assertSendResolvesWithTheResultOfTheCommand);
    test("test_get_first_page_error_keeps_the_first_error_of_the_page", assertGetFirstPageErrorKeepsTheFirstErrorOfThePage);
}

describe("cdp connection", registerConnectionTests);
