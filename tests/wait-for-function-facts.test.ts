import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "./browser-harness.ts";
import { executeExpression, waitForExpression, waitForFunction } from "./cdp.ts";

registerBrowserHooks(import.meta.url);

test("test_a_failed_function_wait_names_the_page_facts", async () => {
    // Step: the page throws an error that nothing catches.
    await executeExpression("setTimeout(() => { throw new Error('first page fault'); }); setTimeout(() => { window.hasThrown = true; }, 20)");
    await waitForExpression("window.hasThrown");
    // Step: the wait for a function that does not exist fails.
    const error = await waitForFunction("noSuchFunction", 100).then(() => assert.fail("the wait did not fail"), (reason: Error) => reason);
    // Step: the error text names the address, the page state, each script with its reply, and the first page error.
    assert.match(error.message, /noSuchFunction was not defined within 100ms/);
    assert.ok(error.message.includes(`"url":"http://localhost:${SERVER_PORT}/"`), error.message);
    assert.ok(error.message.includes(`"readyState":"complete"`), error.message);
    assert.match(error.message, /viewer\.js","status":200,"length":[1-9]\d+/);
    assert.match(error.message, /first page fault/);
});
