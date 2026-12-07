/* eslint-disable check-file/filename-naming-convention -- the filename matches the node-text-line-breaks-helpers.ts naming of the sibling files, and a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";
import { SOURCE } from "./node-text-line-breaks-helpers.ts";

interface Hint { text: string; fontSize: number; gapBelowBox: number; leftOffset: number; hintHeight: number }
interface MeasuredHints { labelFont: number; text: Hint; notes: Hint }

function getMeasureHintsExpression(): string {
    return `JSON.stringify((() => {
        const labelFont = parseFloat(getComputedStyle(document.querySelector('#nodeTextInput').closest('label').querySelector('span')).fontSize);
        const read = (boxId, hintId) => {
            const box = document.getElementById(boxId).getBoundingClientRect();
            const hint = document.getElementById(hintId);
            const hintBox = hint.getBoundingClientRect();
            return { text: hint.textContent, fontSize: parseFloat(getComputedStyle(hint).fontSize), gapBelowBox: hintBox.top - box.bottom, leftOffset: hintBox.left - box.left, hintHeight: hintBox.height };
        };
        return { labelFont, text: read('nodeTextInput', 'nodeTextHint'), notes: read('nodeNotesInput', 'nodeNotesHint') };
    })())`;
}

async function measureHints(): Promise<MeasuredHints> {
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    return JSON.parse(await executeExpression(getMeasureHintsExpression()));
}

function assertHintIsTinyAndJustBelowBox(hint: Hint, labelFont: number) {
    assert.equal(hint.text, "shift-enter: new line");
    assert.ok(hint.fontSize < labelFont, `hint font ${hint.fontSize}px, label font ${labelFont}px`);
    assert.ok(hint.fontSize <= 11);
    const gapIsNotNegative = hint.gapBelowBox >= 0;
    const gapIsAtMostEightPixels = hint.gapBelowBox <= 8;
    const gapIsInRange = gapIsNotNegative && gapIsAtMostEightPixels;
    assert.ok(gapIsInRange, `gap ${hint.gapBelowBox}px`);
    assert.ok(hint.hintHeight <= 16, `hint height ${hint.hintHeight}px`);
}

async function assertEachTextBoxHasOneTinyHelperLineBelowIt() {
    const measured = await measureHints();
    console.log(`MEASURED hints: ${JSON.stringify(measured)}`);
    for (const hint of [measured.text, measured.notes]) {
        assertHintIsTinyAndJustBelowBox(hint, measured.labelFont);
    }
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_each_text_box_has_one_tiny_helper_line_below_it", assertEachTextBoxHasOneTinyHelperLineBelowIt);
}

if (import.meta.main) {
    main();
}
