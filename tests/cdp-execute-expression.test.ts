import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression } from "./cdp.ts";

registerBrowserHooks(import.meta.url);

test("test_execute_expression_fails_when_the_page_expression_throws", async () => {
    // Step: the page expression throws, so the call fails with the text of the page error.
    await assert.rejects(executeExpression("(() => { throw new Error('page action fault'); })()"), /page expression failed: Error: page action fault/);
});

test("test_execute_expression_gives_the_value_of_the_page_expression", async () => {
    // Step: the page expression returns, so the call gives its value.
    assert.equal(await executeExpression("1 + 2"), 3);
});
