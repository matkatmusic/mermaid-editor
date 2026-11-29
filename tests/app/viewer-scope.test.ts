import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression } from "../cdp.ts";

registerBrowserHooks(import.meta.url);

test('test_history_on_the_page_is_the_browser_history', async () => {
    assert.equal(await executeExpression("window.history instanceof History"), true);
});

test('test_Text_on_the_page_is_the_browser_Text', async () => {
    assert.equal(await executeExpression("new Text('a') instanceof Node"), true);
});

test('test_Range_on_the_page_is_the_browser_Range', async () => {
    assert.equal(await executeExpression("Function.prototype.toString.call(Range).includes('[native code]')"), true);
});

test('test_getSelection_on_the_page_is_the_browser_getSelection', async () => {
    assert.equal(await executeExpression("Function.prototype.toString.call(window.getSelection).includes('[native code]')"), true);
});

test('test_library_names_are_not_page_names', async () => {
    assert.equal(await executeExpression("typeof EditorView"), 'undefined');
});
