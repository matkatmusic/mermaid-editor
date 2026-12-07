import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { getCodeLabel, getFence, getLongIntro,buildRectSource, loadSource, measureMainNode } from "./code-fence-block-helpers.ts";

async function assertLinesBetweenTwoFencesAreDrawnAsOneMonospaceCodeBlockWithoutTheFences() {
    await loadSource(buildRectSource(getCodeLabel()));
    const measured = await measureMainNode("B_ONE", "rect");
    console.log(`MEASURED code block: ${JSON.stringify(measured)}`);
    assert.equal(measured.codeCount, 1, JSON.stringify(measured));
    assert.ok(measured.code, JSON.stringify(measured));
    assert.equal(measured.code!.display, "block");
    assert.equal(measured.code!.whiteSpace, "pre");
    assert.ok(measured.code!.fontFamily.includes("monospace"), measured.code!.fontFamily);
    assert.equal(measured.code!.text, "if (a) {\n  go();\n}");
    assert.ok(!measured.nodeText.includes("`"), measured.nodeText);
    assert.ok(measured.nodeText.includes(getLongIntro()), measured.nodeText);
    assert.ok(measured.nodeText.includes("Outro"), measured.nodeText);
}

async function assertLoneOpeningFenceIsDrawnAsPlainText() {
    await loadSource(buildRectSource(["before", getFence(), "after"].join("<br/>")));
    const measured = await measureMainNode("B_ONE", "rect");
    assert.equal(measured.codeCount, 0, JSON.stringify(measured));
    assert.ok(measured.nodeText.includes("```"), measured.nodeText);
}

async function assertSingleBackticksStillDrawAnInlineCodeSpan() {
    await loadSource(buildRectSource("run #96;go();#96; now"));
    const measured = await measureMainNode("B_ONE", "rect");
    assert.equal(measured.codeCount, 1, JSON.stringify(measured));
    assert.equal(measured.code!.display, "inline");
    assert.equal(measured.code!.text, "go();");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_lines_between_two_fences_are_drawn_as_one_monospace_code_block_without_the_fences", assertLinesBetweenTwoFencesAreDrawnAsOneMonospaceCodeBlockWithoutTheFences);
    test("test_a_lone_opening_fence_is_drawn_as_plain_text", assertLoneOpeningFenceIsDrawnAsPlainText);
    test("test_single_backticks_still_draw_an_inline_code_span", assertSingleBackticksStillDrawAnInlineCodeSpan);
}

if (import.meta.main) {
    main();
}
