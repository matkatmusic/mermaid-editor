import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { BODY, loadSource, readPressedButtons, selectBlockWithMouse } from "./node-align-helpers.ts";

async function assertInspectorShowsCentreForBlockWithoutAlignLine() {
    await loadSource(BODY);
    await selectBlockWithMouse("B_START");
    assert.deepEqual((await readPressedButtons()).sort(), ["center", "center"]);
    // const label = await executeExpression("document.querySelector('#nodeAlignRow').textContent");
    const label = await executeExpression<string>("document.querySelector('#nodeAlignRow').textContent");
    assert.ok(label.includes("Text align"), label);
}

async function assertEveryAlignButtonHasAriaLabelAndSvgIcon() {
    await loadSource(BODY);
    await selectBlockWithMouse("B_START");
    // const report = JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#nodeAlignRow button')].map((button) => ({ label: button.getAttribute('aria-label'), pressed: button.getAttribute('aria-pressed'), hasSvg: !!button.querySelector('svg') })))`));
    const report: { label: string | null; pressed: string | null; hasSvg: boolean }[] = JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#nodeAlignRow button')].map((button) => ({ label: button.getAttribute('aria-label'), pressed: button.getAttribute('aria-pressed'), hasSvg: !!button.querySelector('svg') })))`));
    assert.equal(report.length, 6);
    for (const entry of report) {
        assert.ok(entry.label, JSON.stringify(entry));
        const isPressedTrue = entry.pressed === "true";
        const isPressedFalse = entry.pressed === "false";
        const isPressedBoolean = isPressedTrue || isPressedFalse;
        assert.ok(isPressedBoolean, JSON.stringify(entry));
        assert.ok(entry.hasSvg, JSON.stringify(entry));
    }
}

async function assertInspectorShowsStoredValueOfSelectedBlock() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"right"}\n%% ==props==: {"blockId":"B_END","alignment":"top","justification":"left"}`);
    await selectBlockWithMouse("B_START");
    assert.deepEqual((await readPressedButtons()).sort(), ["bottom", "right"]);
    await selectBlockWithMouse("B_END");
    assert.deepEqual((await readPressedButtons()).sort(), ["left", "top"]);
}

function registerNodeAlignInspectorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_inspector_shows_centre_and_centre_pressed_for_a_block_without_an_align_line", assertInspectorShowsCentreForBlockWithoutAlignLine);
    test("test_every_align_button_has_an_aria_label_and_an_svg_icon", assertEveryAlignButtonHasAriaLabelAndSvgIcon);
    test("test_the_inspector_shows_the_stored_value_of_the_selected_block", assertInspectorShowsStoredValueOfSelectedBlock);
}

describe("node_align_inspector", registerNodeAlignInspectorTests);
