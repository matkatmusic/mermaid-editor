import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../../tests/cdp.ts";

function executeNewButtonClickExpression() {
    return executeExpression("document.getElementById('newBtn').click()");
}

async function test_new_button_gives_a_diagram_with_one_new_block_and_no_current_file() {
    // Scenario: with a file loaded, the New button starts a diagram that belongs to no file.
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeAndWaitForRender(executeNewButtonClickExpression);
    // the state holds no file name and the code box holds the new block.
    assert.equal(await executeExpression("state.currentName"), null);
    assert.equal(await executeExpression("sessionStorage.getItem('tabOpenedFile')"), null);
    assert.ok((await executeExpression<string>("codeBox.value")).startsWith("flowchart TD\n  B_NEW[New idea]"));
}

async function test_a_click_in_the_file_menu_closes_the_menu() {
    // Scenario: an open File menu closes after a click on one of its items.
    await executeExpression("document.getElementById('fileMenu').open = true");
    await executeAndWaitForRender(executeNewButtonClickExpression);
    assert.equal(await executeExpression("document.getElementById('fileMenu').open"), false);
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_new_button_gives_a_diagram_with_one_new_block_and_no_current_file", test_new_button_gives_a_diagram_with_one_new_block_and_no_current_file);
    test("test_a_click_in_the_file_menu_closes_the_menu", test_a_click_in_the_file_menu_closes_the_menu);
}

if (import.meta.main) {
    main();
}
