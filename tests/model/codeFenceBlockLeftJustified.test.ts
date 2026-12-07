import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { getCodeLabel, getCodePaddingPx, getTolerancePx,buildRectSource, loadSource, measureMainNode } from "./code-fence-block-helpers.ts";

async function assertCodeBlockIsLeftJustifiedWhenNoJustificationIsSet() {
    await loadSource(buildRectSource(getCodeLabel()));
    const measured = await measureMainNode("B_ONE", "rect");
    assert.equal(measured.code!.textAlign, "left");
    assert.ok(Math.abs(measured.code!.left - measured.labelLeft) < getTolerancePx(), JSON.stringify(measured));
    const [firstLineLeft, ...otherLineLefts] = measured.lineLefts;
    assert.ok(Math.abs(firstLineLeft - (measured.code!.left + getCodePaddingPx())) < getTolerancePx(), JSON.stringify(measured));
    for (const lineLeft of otherLineLefts)
        assert.ok(Math.abs(lineLeft - firstLineLeft) < getTolerancePx(), JSON.stringify(measured));
}

async function assertCodeBlockIsLeftJustifiedWhenTheBlockTextIsRightJustified() {
    await loadSource(buildRectSource(getCodeLabel(), ['%% ==props==: {"blockId":"B_ONE","alignment":"center","justification":"right","width":500,"height":200}']));
    const measured = await measureMainNode("B_ONE", "rect");
    // The text box moves right; the code lines stay left and the other text follows the right justification.
    assert.equal(measured.code!.textAlign, "left");
    assert.ok(Math.abs(measured.code!.left - measured.labelLeft) < getTolerancePx(), JSON.stringify(measured));
    const outroRect = measured.textRects[measured.textRects.length - 1];
    assert.ok(Math.abs(outroRect.right - measured.code!.right) < getTolerancePx(), JSON.stringify(measured));
    const [firstLineLeft, ...otherLineLefts] = measured.lineLefts;
    for (const lineLeft of otherLineLefts)
        assert.ok(Math.abs(lineLeft - firstLineLeft) < getTolerancePx(), JSON.stringify(measured));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_code_block_is_left_justified_when_no_justification_is_set", assertCodeBlockIsLeftJustifiedWhenNoJustificationIsSet);
    test("test_a_code_block_is_left_justified_when_the_block_text_is_right_justified", assertCodeBlockIsLeftJustifiedWhenTheBlockTextIsRightJustified);
}

if (import.meta.main) {
    main();
}
