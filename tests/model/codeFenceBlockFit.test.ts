import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { getCodeLabel, getFence,assertTextInsideBox, buildHexagonSource, buildRectSource, loadSource, measureMainNode } from "./code-fence-block-helpers.ts";

async function assertCodeBlockFitsInsideRectangleBlock() {
    for (const extraLines of [[], ['%% ==props==: {"blockId":"B_ONE","width":160,"height":60}']]) {
        await loadSource(buildRectSource(getCodeLabel(), extraLines));
        assertTextInsideBox(await measureMainNode("B_ONE", "rect"));
    }
}

async function assertCodeBlockFitsInsideHexagonDecision() {
    for (const extraLines of [[], ['%% ==props==: {"blockId":"Q_ONE","width":160,"height":60}']]) {
        await loadSource(buildHexagonSource(getCodeLabel(), extraLines));
        assertTextInsideBox(await measureMainNode("Q_ONE", "polygon"));
    }
}

async function assertLongCodeLineIsNotWrappedAndStaysInsideBlock() {
    const longLine = "const veryLongName = " + "x".repeat(90) + ";";
    await loadSource(buildRectSource([getFence(), longLine, getFence()].join("<br/>")));
    const measured = await measureMainNode("B_ONE", "rect");
    assert.equal(measured.code!.text, longLine);
    const roundedTops: number[] = [];
    for (const rect of measured.textRects) {
        roundedTops.push(Math.round(rect.top));
    }
    assert.equal(new Set(roundedTops).size, 1, JSON.stringify(measured));
    assertTextInsideBox(measured);
}

function registerCodeFenceBlockFitTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_code_block_fits_inside_a_rectangle_block_with_and_without_a_size_line", assertCodeBlockFitsInsideRectangleBlock);
    test("test_a_code_block_fits_inside_a_hexagon_decision_with_and_without_a_size_line", assertCodeBlockFitsInsideHexagonDecision);
    test("test_a_code_line_longer_than_80_characters_is_not_wrapped_and_stays_inside_the_block", assertLongCodeLineIsNotWrappedAndStaysInsideBlock);
}

describe("code fence block fit", registerCodeFenceBlockFitTests);
