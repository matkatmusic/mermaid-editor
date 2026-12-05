import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { KeyName, dispatchKeyPress } from "../../real-input.ts";
import { replaceLineAndTypeNewTextThenTab } from "./node-text-real-tab-helpers.ts";

function listLinesThatHold(lines: string[], text: string): string[] {
    const matchingLines: string[] = [];
    for (const line of lines) {
        const holdsText = line.includes(text);
        if (holdsText)
            matchingLines.push(line);
    }
    return matchingLines;
}

async function assertRealTabReplacesABlockTextThatHoldsAClosingSquareBracket() {
    await replaceLineAndTypeNewTextThenTab("B_MIDDLE", '  B_MIDDLE["Middle"]', '  B_MIDDLE["Take the script run:\\nscript = scriptsToRun[i];"]', "Halfway");
    const lines: string[] = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes('  B_MIDDLE["Halfway"]'), listLinesThatHold(lines, "B_MIDDLE[").join("|"));
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
}

async function assertRealTabReplacesAQuestionTextThatHoldsAClosingCurlyBracket() {
    await replaceLineAndTypeNewTextThenTab("Q_FIRST", '  Q_FIRST{"First decision"}', '  Q_FIRST{"Is a == {x}?"}', "Can I pause?");
    const lines: string[] = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes('  Q_FIRST{"Can I pause?"}'), listLinesThatHold(lines, "Q_FIRST{").join("|"));
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
}

async function assertRealTabWritesNewTextThatHoldsAClosingSquareBracketAndASecondEditReplacesIt() {
    await replaceLineAndTypeNewTextThenTab("B_MIDDLE", '  B_MIDDLE["Middle"]', '  B_MIDDLE["Middle"]', "item[i]");
    assert.ok((await executeExpression<string>("codeBox.value")).split("\n").includes('  B_MIDDLE["item[i]"]'));
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    await send("Input.insertText", { text: "Done" });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
    assert.ok((await executeExpression<string>("codeBox.value")).split("\n").includes('  B_MIDDLE["Done"]'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_real_tab_replaces_a_block_text_that_holds_a_closing_square_bracket", assertRealTabReplacesABlockTextThatHoldsAClosingSquareBracket);
    test("test_real_tab_replaces_a_question_text_that_holds_a_closing_curly_bracket", assertRealTabReplacesAQuestionTextThatHoldsAClosingCurlyBracket);
    test("test_real_tab_writes_new_text_that_holds_a_closing_square_bracket_and_a_second_edit_replaces_it", assertRealTabWritesNewTextThatHoldsAClosingSquareBracketAndASecondEditReplacesIt);
}

if (import.meta.main) {
    main();
}
