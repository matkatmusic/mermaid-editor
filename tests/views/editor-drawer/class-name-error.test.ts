import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const BLOCKS = ["flowchart TD", '  B_ONE["One"]'];

async function showSource(classDefLine: string) {
    await resetEditorFixture();
    await setEditorSource([...BLOCKS, classDefLine].join("\n"));
    await waitForRender();
}

function readError() {
    return executeExpression<string>("document.getElementById('error').textContent");
}

test("test_a_class_def_with_a_space_in_the_name_shows_an_error_with_its_line_number", async () => {
    await showSource("  classDef high-level job fill:#d9ff1a,stroke:#000000,fill:#3370ff");
    assert.match(await readError(), /Line 3: The text after the class name "high-level" is not a style list\. A class name can not have a space\./);
    assert.equal(await executeExpression("document.querySelector('#error button[data-line=\"3\"]').textContent"), "Line 3");
});

test("test_a_class_def_with_two_names_and_a_comma_shows_an_error", async () => {
    await showSource("  classDef red,blue fill:#ff0000");
    assert.match(await readError(), /Line 3: Class name "red,blue": A class name can not have ","\./);
});

test("test_a_loaded_file_with_two_color_names_for_one_block_keeps_both_and_shows_an_error", async () => {
    const source = [...BLOCKS, "  B_ONE:::red", "  class B_ONE blue"].join("\n");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    assert.match(await executeExpression<string>("codeBox.value"), /B_ONE:::red\n  class B_ONE blue/);
    assert.match(await readError(), /Line 4: block "B_ONE" has two color names: "red" and "blue"\. A block can have only one\./);
});

test("test_the_error_goes_away_when_the_class_def_line_is_correct", async () => {
    await showSource("  classDef a:b fill:#ff0000");
    await setEditorSource([...BLOCKS, "  classDef a-b fill:#ff0000"].join("\n"));
    await waitForRender();
    assert.equal(await readError(), "");
});

test("test_a_loaded_file_with_two_names_in_one_class_def_shows_two_class_defs_and_no_error", async () => {
    const source = [...BLOCKS, "  classDef red,blue fill:#ff0000"].join("\n");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    const lines = await executeExpression<string[]>("codeBox.value.split('\\n')");
    assert.deepEqual(lines.slice(0, 4), [...BLOCKS, "  classDef red fill:#ff0000", "  classDef blue fill:#ff0000"]);
    assert.equal(await readError(), "");
});

test("test_a_save_of_a_typed_line_with_two_names_keeps_the_typed_line_and_its_error", async () => {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: [...BLOCKS, "  classDef green fill:#00ff00"].join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await setEditorSource([...BLOCKS, "  classDef red,blue fill:#ff0000"].join("\n"));
    await waitForRender();
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-fill'); input.value = '#0000ff'; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await executeExpression("window.editorActionPromise");
    await executeExpression("document.getElementById('classesDialog').close()");
    // The watch event of this save arrives after the save.
    await waitMilliseconds(700);
    assert.match(await executeExpression<string>("codeBox.value"), /classDef red,blue fill:#0000ff/);
    assert.match(await readError(), /Class name "red,blue"/);
});

test("test_the_saved_file_has_the_two_class_defs_after_an_edit", async () => {
    const source = [...BLOCKS, "  classDef red,blue fill:#ff0000"].join("\n");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-fill'); input.value = '#00ff00'; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await executeExpression("window.editorActionPromise");
    await executeExpression("document.getElementById('classesDialog').close()");
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`)).text();
    assert.ok(!saved.includes("classDef red,blue"), saved);
    assert.ok(saved.includes("classDef blue fill:#ff0000"), saved);
});
