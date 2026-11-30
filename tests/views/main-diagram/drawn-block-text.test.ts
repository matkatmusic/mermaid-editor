import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { clickNodeWithMouse } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// In the .mmd file a backtick is #96; and a line break is <br/>; the three-backtick lines are the fences.
const CODE_LABEL = "Intro<br/>#96;#96;#96;<br/>go();<br/>done();<br/>#96;#96;#96;<br/>End";
const CHOICE_SOURCE = [
    "flowchart TD",
    '  B_A["Start"]',
    '  Q_B{"Ask<br/>again"}',
    '  Q_CHOICE_YES["Yes"]',
    '  Q_CHOICE_NO["No"]',
    "  B_A --> Q_B",
    "  Q_B --> Q_CHOICE_YES",
    "  Q_B --> Q_CHOICE_NO",
].join("\n");

async function loadLines(...lines: string[]) {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", ...lines].join("\n"));
}
async function readMainText(id: string) {
    return await executeExpression<string>(`readMainDrawnText(document.querySelector('#diagram g.node[id*="flowchart-${id}-"]'))`);
}
async function readPhoneText(id: string) {
    return await executeExpression<string>(`readPhoneDrawnText(document.querySelector('#phoneDiagram [data-node-id="${id}"]'))`);
}

test("test_the_main_diagram_reader_reads_two_lines_of_a_block", async () => {
    await loadLines('  B_ONE["First<br/>Second"]');
    assert.equal(await readMainText("B_ONE"), "First\nSecond");
});
test("test_the_main_diagram_reader_leaves_out_the_level_badge", async () => {
    // A level gives the block a badge, which is not part of the text.
    await loadLines('  %% ==props==: {"blockId":"B_ONE","level":5}', '  B_ONE["First<br/>Second"]');
    assert.equal(await readMainText("B_ONE"), "First\nSecond");
});
test("test_the_main_diagram_reader_reads_a_code_block_between_text_lines", async () => {
    await loadLines(`  B_ONE["${CODE_LABEL}"]`);
    assert.equal(await readMainText("B_ONE"), "Intro\ngo();\ndone();\nEnd");
});
test("test_the_phone_view_reader_reads_two_lines_of_a_block", async () => {
    await loadLines('  B_ONE["First<br/>Second"]');
    await clickNodeWithMouse("B_ONE");
    assert.equal(await readPhoneText("B_ONE"), "First\nSecond");
});
test("test_the_phone_view_reader_reads_a_code_block_between_text_lines", async () => {
    await loadLines(`  B_ONE["${CODE_LABEL}"]`);
    await clickNodeWithMouse("B_ONE");
    assert.equal(await readPhoneText("B_ONE"), "Intro\ngo();\ndone();\nEnd");
});
test("test_the_phone_view_reader_reads_a_decision_and_its_choices", async () => {
    await resetEditorFixture();
    await setEditorSource(CHOICE_SOURCE);
    assert.equal(await readPhoneText("Q_B"), "Ask\nagain");
    assert.equal(await readPhoneText("Q_CHOICE_YES"), "Yes");
});
test("test_the_phone_view_reader_leaves_out_the_arrow_of_a_declined_choice", async () => {
    await resetEditorFixture();
    await setEditorSource(CHOICE_SOURCE);
    // Take one choice; the other one then shows with an arrow that takes it back.
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_YES"]').click(); editorActionPromise`);
    await executeExpression("render()");
    assert.equal(await executeExpression(`document.querySelector('#phoneDiagram [data-node-id="Q_CHOICE_NO"]').hasAttribute('data-revert')`), true);
    assert.equal(await readPhoneText("Q_CHOICE_NO"), "No");
});
