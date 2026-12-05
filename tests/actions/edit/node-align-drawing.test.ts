import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { BODY, loadSource, readLineLeftEdges, readTextGaps } from "./node-align-helpers.ts";

async function assertTextIsLeftJustifiedInASizedBlock() {
    // Scenario: the block is 400 wide and the text is short, so the gaps show the justification.
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"left","width":400,"height":120}`);
    const left = await readTextGaps("B_START");
    const leftGapIsSmall = left.left < 40;
    const rightGapIsLarge = left.right > 200;
    const textIsLeftJustified = leftGapIsSmall && rightGapIsLarge;
    assert.ok(textIsLeftJustified, JSON.stringify(left));
}

async function assertTextIsRightJustifiedInASizedBlock() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"right","width":400,"height":120}`);
    const right = await readTextGaps("B_START");
    const rightGapIsSmall = right.right < 40;
    const leftGapIsLarge = right.left > 200;
    const textIsRightJustified = rightGapIsSmall && leftGapIsLarge;
    assert.ok(textIsRightJustified, JSON.stringify(right));
}

async function assertTextIsCentredInASizedBlock() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","width":400,"height":120}`);
    const centre = await readTextGaps("B_START");
    assert.ok(Math.abs(centre.left - centre.right) < 3, JSON.stringify(centre));
}

async function assertASizedBlockDrawsItsTextLeftOrRightOrCentred() {
    await assertTextIsLeftJustifiedInASizedBlock();
    await assertTextIsRightJustifiedInASizedBlock();
    await assertTextIsCentredInASizedBlock();
}

async function assertTextIsAtTheTopOfASizedBlock() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"top","justification":"center","width":300,"height":200}`);
    const top = await readTextGaps("B_START");
    const topGapIsSmall = top.top < 40;
    const bottomGapIsLarge = top.bottom > 100;
    const textIsAtTheTop = topGapIsSmall && bottomGapIsLarge;
    assert.ok(textIsAtTheTop, JSON.stringify(top));
}

async function assertTextIsAtTheBottomOfASizedBlock() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"center","width":300,"height":200}`);
    const bottom = await readTextGaps("B_START");
    const bottomGapIsSmall = bottom.bottom < 40;
    const topGapIsLarge = bottom.top > 100;
    const textIsAtTheBottom = bottomGapIsSmall && topGapIsLarge;
    assert.ok(textIsAtTheBottom, JSON.stringify(bottom));
}

async function assertTextIsInTheMiddleOfASizedBlock() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","width":300,"height":200}`);
    const middle = await readTextGaps("B_START");
    assert.ok(Math.abs(middle.top - middle.bottom) < 3, JSON.stringify(middle));
}

async function assertASizedBlockDrawsItsTextAtTheTopOrTheBottomOrTheMiddle() {
    await assertTextIsAtTheTopOfASizedBlock();
    await assertTextIsAtTheBottomOfASizedBlock();
    await assertTextIsInTheMiddleOfASizedBlock();
}

async function assertASizedHexagonDecisionDrawsItsTextLeftAndTopOrRightAndBottom() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"Q_A","alignment":"top","justification":"left","width":500,"height":200}`);
    const leftTop = await readTextGaps("Q_A");
    assert.ok(leftTop.left < leftTop.right - 100, JSON.stringify(leftTop));
    assert.ok(leftTop.top < leftTop.bottom - 40, JSON.stringify(leftTop));
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"Q_A","alignment":"bottom","justification":"right","width":500,"height":200}`);
    const rightBottom = await readTextGaps("Q_A");
    assert.ok(rightBottom.right < rightBottom.left - 100, JSON.stringify(rightBottom));
    assert.ok(rightBottom.bottom < rightBottom.top - 40, JSON.stringify(rightBottom));
}

function getTwoLineSource() {
    return BODY.replace('B_START["Start"]', 'B_START["A much longer first line<br/>Hi"]');
}

async function assertLeftJustifiedLinesShareTheirLeftEdge() {
    // Scenario: line 2 is short; its left edge shows the justification.
    await loadSource(`${getTwoLineSource()}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"left"}`);
    const left = await readLineLeftEdges("B_START");
    assert.ok(Math.abs(left.last - left.first) < 2, JSON.stringify(left));
}

async function assertRightJustifiedShortLineStartsFarFromTheLeftEdge() {
    await loadSource(`${getTwoLineSource()}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"right"}`);
    const right = await readLineLeftEdges("B_START");
    assert.ok(right.last - right.first > 50, JSON.stringify(right));
}

async function assertCentredShortLineStartsBetweenTheLeftAndRightEdges() {
    await loadSource(`${getTwoLineSource()}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"right"}`);
    const right = await readLineLeftEdges("B_START");
    await loadSource(getTwoLineSource());
    const centre = await readLineLeftEdges("B_START");
    const centreOffset = centre.last - centre.first;
    const centreOffsetIsPastTheLeftOffset = centreOffset > 20;
    const centreOffsetIsBelowTheRightOffset = centreOffset < right.last - right.first;
    const textIsCentred = centreOffsetIsPastTheLeftOffset && centreOffsetIsBelowTheRightOffset;
    assert.ok(textIsCentred, JSON.stringify([centre, right]));
}

async function assertAnUnsizedBlockWithTwoLinesShowsTheJustification() {
    await assertLeftJustifiedLinesShareTheirLeftEdge();
    await assertRightJustifiedShortLineStartsFarFromTheLeftEdge();
    await assertCentredShortLineStartsBetweenTheLeftAndRightEdges();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_sized_block_draws_its_text_left_or_right_or_centred", assertASizedBlockDrawsItsTextLeftOrRightOrCentred);
    test("test_a_sized_block_draws_its_text_at_the_top_or_the_bottom_or_the_middle", assertASizedBlockDrawsItsTextAtTheTopOrTheBottomOrTheMiddle);
    test("test_a_sized_hexagon_decision_draws_its_text_left_and_top_or_right_and_bottom", assertASizedHexagonDecisionDrawsItsTextLeftAndTopOrRightAndBottom);
    test("test_an_unsized_block_with_two_lines_shows_the_justification", assertAnUnsizedBlockWithTwoLinesShowsTheJustification);
}

if (import.meta.main) {
    main();
}
