import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression } from "../cdp.ts";

async function assertHistoryOnThePageIsTheBrowserHistory() {
    assert.equal(await executeExpression("window.history instanceof History"), true);
}

async function assertTextOnThePageIsTheBrowserText() {
    assert.equal(await executeExpression("new Text('a') instanceof Node"), true);
}

async function assertRangeOnThePageIsTheBrowserRange() {
    assert.equal(await executeExpression("Function.prototype.toString.call(Range).includes('[native code]')"), true);
}

async function assertGetSelectionOnThePageIsTheBrowserGetSelection() {
    assert.equal(await executeExpression("Function.prototype.toString.call(window.getSelection).includes('[native code]')"), true);
}

async function assertLibraryNamesAreNotPageNames() {
    assert.equal(await executeExpression("typeof EditorView"), 'undefined');
}

function registerViewerScopeTests() {
    registerBrowserHooks(import.meta.url);
    test('test_history_on_the_page_is_the_browser_history', assertHistoryOnThePageIsTheBrowserHistory);
    test('test_Text_on_the_page_is_the_browser_Text', assertTextOnThePageIsTheBrowserText);
    test('test_Range_on_the_page_is_the_browser_Range', assertRangeOnThePageIsTheBrowserRange);
    test('test_getSelection_on_the_page_is_the_browser_getSelection', assertGetSelectionOnThePageIsTheBrowserGetSelection);
    test('test_library_names_are_not_page_names', assertLibraryNamesAreNotPageNames);
}

describe("viewer scope", registerViewerScopeTests);
