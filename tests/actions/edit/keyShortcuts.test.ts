import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";
import { installDefaultPreventedKeydownRecorder,initShortcutTest, getThreeBlocksSource } from "./key-shortcuts-helpers.ts";

// registerBrowserHooks(import.meta.url, openEditorDrawer);

async function assertCmdSSavesTheDiagramWhileTypingInTheSourceEditor() {
    await initShortcutTest('flowchart TD\n  B_UNIQUE_SAVE_MARK["mark"]');
    // Step: before the key, the file on disk does not hold the typed text.
    // const fileBefore = await executeExpression(`fetch('/api/diagrams/${getEditorFixtureName()}').then((response) => response.text())`);
    const fileBefore = await executeExpression<string>(`fetch('/api/diagrams/${getEditorFixtureName()}').then((response) => response.text())`);
    assert.ok(!fileBefore.includes("B_UNIQUE_SAVE_MARK"));
    await executeExpression("codeBox.focus()");
    await dispatchKeyPress(KeyName.S, Modifier.Meta);
    // const fileAfter = await executeExpression(`fetch('/api/diagrams/${getEditorFixtureName()}').then((response) => response.text())`);
    const fileAfter = await executeExpression<string>(`fetch('/api/diagrams/${getEditorFixtureName()}').then((response) => response.text())`);
    assert.ok(fileAfter.includes("B_UNIQUE_SAVE_MARK"));
}

async function assertCmdSBlocksTheBrowserSavePageDialog() {
    await initShortcutTest(getThreeBlocksSource());
    await installDefaultPreventedKeydownRecorder();
    await dispatchKeyPress(KeyName.S, Modifier.Meta);
    assert.deepEqual(await executeExpression("window.defaultPreventedKeys"), [true]);
}

async function assertCmdFPutsTheCursorInSearchNodesAndSelectsItsText() {
    await initShortcutTest(getThreeBlocksSource());
    // await executeExpression("document.getElementById('searchInput').value = 'hello'; codeBox.focus()");
    // Inside the Editor Drawer text, Cmd-F opens the drawer find box: tests/views/editor-drawer/source-find-open-and-replace.test.ts.
    await executeExpression("document.getElementById('searchInput').value = 'hello'; document.activeElement.blur()");
    await dispatchKeyPress(KeyName.F, Modifier.Meta);
    // const state = await executeExpression("JSON.stringify({ id: document.activeElement.id, start: searchInput.selectionStart, end: searchInput.selectionEnd })");
    const state = await executeExpression<string>("JSON.stringify({ id: document.activeElement.id, start: searchInput.selectionStart, end: searchInput.selectionEnd })");
    // assert.deepEqual(JSON.parse(state), { id: "searchInput", start: 0, end: 5 });
    assert.deepEqual(JSON.parse(state) as { id: string; start: number | null; end: number | null }, { id: "searchInput", start: 0, end: 5 });
}

function registerKeyShortcutTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    // Task 52
    test("test_cmd_s_saves_the_diagram_while_typing_in_the_source_editor", assertCmdSSavesTheDiagramWhileTypingInTheSourceEditor);
    test("test_cmd_s_blocks_the_browser_save_page_dialog", assertCmdSBlocksTheBrowserSavePageDialog);
    // Task 53
    test("test_cmd_f_puts_the_cursor_in_search_nodes_and_selects_its_text", assertCmdFPutsTheCursorInSearchNodesAndSelectsItsText);
}

describe("key shortcuts", registerKeyShortcutTests);
