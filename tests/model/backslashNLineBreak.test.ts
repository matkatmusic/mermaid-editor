import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression, send, waitMilliseconds } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../real-input.ts";

function getFirstLine() {
    return "if (i < puzzle.size())";
}

function getSecondLine() {
    return "Is there a pair of the original puzzle left to look at?";
}

// The label holds a literal backslash and the letter n, as the user types it in the file.
function getLabel() {
    return `${getFirstLine()}\\n${getSecondLine()}`;
}

function getBlockSource() {
    return `flowchart TD\n  B_A["${getLabel()}"]\n  B_B["Next"]\n  B_A --> B_B`;
}

function getDecisionSource() {
    return [
        "flowchart TD",
        `  Q_ASK{"${getLabel()}"}`,
        `  Q_CHOICE_ASK_YES["Yes\\nSure"]`,
        `  Q_CHOICE_ASK_NO["No\\nNever"]`,
        '  B_END["End"]',
        "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
        "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    ].join("\n");
}

async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(500);
}

async function assertPhoneBlockRowDrawsALiteralBackslashNAsALineBreak() {
    await loadSource(getBlockSource());
    await dispatchMouseClickOnNode("B_B");
    // await waitMilliseconds(500);
    // const phone = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const phone: { breaks: number; lines: string[]; text: string } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const block = document.querySelector('#phoneDiagram [data-node-id="B_A"]');
        // return { breaks: block.querySelectorAll('br').length, lines: block.innerText.split('\\n'), text: block.textContent };
        const text = block.querySelector('span');
        return { breaks: block.querySelectorAll('br').length, lines: text.innerText.split('\\n'), text: text.textContent };
    })())`));
    assert.equal(phone.breaks, 1);
    assert.deepEqual(phone.lines, [getFirstLine(), getSecondLine()]);
    assert.ok(!phone.text.includes("\\n"));
}

async function assertPhoneQuestionRowAndChoiceButtonsDrawALiteralBackslashNAsALineBreak() {
    await loadSource(getDecisionSource());
    await dispatchMouseClickOnNode("Q_ASK");
    // await waitMilliseconds(500);
    // const phone = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const phone: { questionBreaks: number; questionLines: string[]; buttonBreaks: number[]; buttonLines: string[][] } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const question = document.querySelector('#phoneDiagram .phone-question');
        const buttons = [...document.querySelectorAll('#phoneDiagram .phone-choice')];
        // return { questionBreaks: question.querySelectorAll('br').length, questionLines: question.innerText.split('\\n'), buttonBreaks: buttons.map((button) => button.querySelectorAll('br').length), buttonLines: buttons.map((button) => button.innerText.split('\\n')) };
        return { questionBreaks: question.querySelectorAll('br').length, questionLines: question.querySelector('span').innerText.split('\\n'), buttonBreaks: buttons.map((button) => button.querySelectorAll('br').length), buttonLines: buttons.map((button) => button.innerText.split('\\n')) };
    })())`));
    assert.equal(phone.questionBreaks, 1);
    assert.deepEqual(phone.questionLines, [getFirstLine(), getSecondLine()]);
    assert.deepEqual(phone.buttonBreaks, [1, 1]);
    assert.deepEqual(phone.buttonLines.sort(), [["No", "Never"], ["Yes", "Sure"]]);
}

async function assertDestinationListAndWalkBackWindowShowALiteralBackslashNAsASpace() {
    await loadSource(getDecisionSource());
    await dispatchMouseClickOnNode("B_END");
    // await waitMilliseconds(300);
    const optionTexts: string[] = JSON.parse(await executeExpression("JSON.stringify([...document.querySelectorAll('#destinationSelect option')].map((option) => option.textContent))"));
    assert.ok(optionTexts.includes(`${getFirstLine()} ${getSecondLine()} (Q_ASK)`), optionTexts.join("|"));
    await executeExpression("document.getElementById('walkBackBtn').click()");
    const buttonTexts: string[] = JSON.parse(await executeExpression("JSON.stringify([...document.querySelectorAll('#walkBackChoices button')].map((button) => button.textContent))"));
    await executeExpression("document.getElementById('walkBackCancelBtn').click()");
    assert.deepEqual(buttonTexts.sort(), ["No Never", "Yes Sure"]);
}

async function assertNodeTextBoxShowsALiteralBackslashNAsALineBreak() {
    await loadSource(getBlockSource());
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), `${getFirstLine()}\n${getSecondLine()}`);
}

async function assertEnterWithoutAChangeLeavesALiteralBackslashNInTheFile() {
    await loadSource(getBlockSource());
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    const before = await executeExpression("codeBox.value");
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
    assert.equal(await executeExpression("codeBox.value"), before);
}

async function assertAnEditWritesTheLineBreakBackAsBackslashNNotBr() {
    await loadSource(getBlockSource());
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    await executeExpression("(() => { const box = document.getElementById('nodeTextInput'); box.focus(); box.setSelectionRange(box.value.length, box.value.length); })()");
    await send("Input.insertText", { text: "!" });
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
    // const lines: string[] = (await executeExpression("codeBox.value")).split("\n");
    const lines: string[] = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes(`  B_A["${getLabel()}!"]`), lines.join("|"));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_phone_block_row_draws_a_literal_backslash_n_as_a_line_break", assertPhoneBlockRowDrawsALiteralBackslashNAsALineBreak);
    test("test_phone_question_row_and_choice_buttons_draw_a_literal_backslash_n_as_a_line_break", assertPhoneQuestionRowAndChoiceButtonsDrawALiteralBackslashNAsALineBreak);
    test("test_destination_list_and_walk_back_window_show_a_literal_backslash_n_as_a_space", assertDestinationListAndWalkBackWindowShowALiteralBackslashNAsASpace);
    test("test_node_text_box_shows_a_literal_backslash_n_as_a_line_break", assertNodeTextBoxShowsALiteralBackslashNAsALineBreak);
    test("test_enter_without_a_change_leaves_a_literal_backslash_n_in_the_file", assertEnterWithoutAChangeLeavesALiteralBackslashNInTheFile);
    test("test_an_edit_writes_the_line_break_back_as_backslash_n_not_br", assertAnEditWritesTheLineBreakBackAsBackslashNNotBr);
}

if (import.meta.main) {
    main();
}
