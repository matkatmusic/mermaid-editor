import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

// In the .mmd file a backtick is #96; a line break is <br/>.
function getCodeLabel() {
    return "Intro<br/>#96;#96;#96;<br/>go();<br/>done();<br/>#96;#96;#96;<br/>End";
}
function getChoiceSource() {
    return [
        "flowchart TD",
        '  B_A["Start"]',
        '  Q_B{"Ask<br/>again"}',
        '  Q_CHOICE_YES["Yes"]',
        '  Q_CHOICE_NO["No"]',
        "  B_A --> Q_B",
        "  Q_B --> Q_CHOICE_YES",
        "  Q_B --> Q_CHOICE_NO",
    ].join("\n");
}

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

async function assertMainReaderReadsTwoLinesOfBlock() {
    await loadLines('  B_ONE["First<br/>Second"]');
    assert.equal(await readMainText("B_ONE"), "First\nSecond");
}
async function assertMainReaderLeavesOutLevelBadge() {
    // A level gives the block a badge, which is not part of the text.
    await loadLines('  %% ==props==: {"blockId":"B_ONE","level":5}', '  B_ONE["First<br/>Second"]');
    assert.equal(await readMainText("B_ONE"), "First\nSecond");
}
async function assertMainReaderReadsCodeBlockBetweenTextLines() {
    await loadLines(`  B_ONE["${getCodeLabel()}"]`);
    assert.equal(await readMainText("B_ONE"), "Intro\ngo();\ndone();\nEnd");
}
async function assertPhoneReaderReadsTwoLinesOfBlock() {
    await loadLines('  B_ONE["First<br/>Second"]');
    await dispatchMouseClickOnNode("B_ONE");
    assert.equal(await readPhoneText("B_ONE"), "First\nSecond");
}
async function assertPhoneReaderReadsCodeBlockBetweenTextLines() {
    await loadLines(`  B_ONE["${getCodeLabel()}"]`);
    await dispatchMouseClickOnNode("B_ONE");
    assert.equal(await readPhoneText("B_ONE"), "Intro\ngo();\ndone();\nEnd");
}
async function assertPhoneReaderReadsDecisionAndItsChoices() {
    await resetEditorFixture();
    await setEditorSource(getChoiceSource());
    assert.equal(await readPhoneText("Q_B"), "Ask\nagain");
    assert.equal(await readPhoneText("Q_CHOICE_YES"), "Yes");
}
async function assertPhoneReaderLeavesOutArrowOfDeclinedChoice() {
    await resetEditorFixture();
    await setEditorSource(getChoiceSource());
    // Take one choice; the other one then shows with an arrow that takes it back.
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_YES"]').click(); editorActionPromise`);
    await executeExpression("render()");
    assert.equal(await executeExpression(`document.querySelector('#phoneDiagram [data-node-id="Q_CHOICE_NO"]').hasAttribute('data-revert')`), true);
    assert.equal(await readPhoneText("Q_CHOICE_NO"), "No");
}

function registerDrawnBlockTextTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_main_diagram_reader_reads_two_lines_of_a_block", assertMainReaderReadsTwoLinesOfBlock);
    test("test_the_main_diagram_reader_leaves_out_the_level_badge", assertMainReaderLeavesOutLevelBadge);
    test("test_the_main_diagram_reader_reads_a_code_block_between_text_lines", assertMainReaderReadsCodeBlockBetweenTextLines);
    test("test_the_phone_view_reader_reads_two_lines_of_a_block", assertPhoneReaderReadsTwoLinesOfBlock);
    test("test_the_phone_view_reader_reads_a_code_block_between_text_lines", assertPhoneReaderReadsCodeBlockBetweenTextLines);
    test("test_the_phone_view_reader_reads_a_decision_and_its_choices", assertPhoneReaderReadsDecisionAndItsChoices);
    test("test_the_phone_view_reader_leaves_out_the_arrow_of_a_declined_choice", assertPhoneReaderLeavesOutArrowOfDeclinedChoice);
}

describe("drawn block text", registerDrawnBlockTextTests);
