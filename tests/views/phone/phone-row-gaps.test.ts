import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

function getRowDiagramBlockLines() {
    // A note button stands above its block, so a block above B_ONE gives its button a neighbour above.
    return [
        '  B_ZERO["Zero"]',
        '  %% ==props==: {"blockId":"B_ONE","note":"about one"}',
        '  B_ONE["One"]',
        '  B_TWO["Two"]',
        '  B_THREE["Three"]',
        '  %% ==props==: {"blockId":"B_FOUR","note":"about four"}',
        '  B_FOUR["Four"]',
        '  B_FIVE["Five"]',
        '  B_SIDE["Side"]',
        '  B_OTHER["Other"]',
    ];
}

function getRowDiagram() {
    // Notes sit on B_ONE and B_FOUR. Second parents sit on B_THREE and B_FIVE.
    const arrowLines = [
        "  B_ZERO --> B_ONE --> B_TWO --> B_THREE --> B_FOUR --> B_FIVE",
        "  B_SIDE --> B_THREE",
        "  B_OTHER --> B_FIVE",
    ];
    return ["flowchart TD", ...getRowDiagramBlockLines(), ...arrowLines].join("\n");
}

function getRowDiagramButtonCount() {
    // B_ONE note, B_THREE side paths, B_FOUR note, B_FIVE side paths.
    return 4;
}

interface ButtonGaps {
    button: string;
    above: number;
    below: number;
}

// A load of a diagram with several start blocks waits for a click on one of them.
async function openRowDiagram() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-row-gaps.mmd', ${JSON.stringify(getRowDiagram())})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_ZERO-\"]') !== null");
    await dispatchMouseClickOnNode("B_ZERO");
    await waitForExpression(`document.querySelectorAll('#phoneDiagram .phone-side-badge').length === ${getRowDiagramButtonCount()}`);
    await waitForTwoFrames();
}

// The space from each button to the nearest block or button above it and below it.
async function measureButtonGaps() {
    return executeExpression<ButtonGaps[]>(`(() => {
        const parts = [...document.querySelectorAll('#phoneDiagram .phone-block, #phoneDiagram .phone-side-badge')];
        return [...document.querySelectorAll('#phoneDiagram .phone-side-badge')].map((button) => {
            const own = button.getBoundingClientRect();
            const rects = parts.filter((part) => part !== button).map((part) => part.getBoundingClientRect());
            const above = Math.max(...rects.filter((rect) => rect.bottom <= own.top + 1).map((rect) => rect.bottom));
            const below = Math.min(...rects.filter((rect) => rect.top >= own.bottom - 1).map((rect) => rect.top));
            return { button: button.textContent, above: Math.round((own.top - above) * 10) / 10, below: Math.round((below - own.bottom) * 10) / 10 };
        });
    })()`);
}

async function assertEachButtonBetweenTwoBlocksHasTwoToThreePixelsAboveAndBelow() {
    await openRowDiagram();
    const gaps = await measureButtonGaps();
    for (const gap of gaps) {
        // The first button has the first block above it, so each button has both neighbours.
        for (const space of [gap.above, gap.below]) {
            assert.ok(space >= 2, JSON.stringify(gaps));
            assert.ok(space <= 3, JSON.stringify(gaps));
        }
    }
}

function getDecisionDiagramBlockLines() {
    return [
        '  B_TOP["Top"]',
        '  Q_ASK{"Ask?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_JOIN["Join"]',
        '  B_END["End"]',
        '  B_SIDE["Side"]',
        '  B_OTHER["Other"]',
    ];
}

function getDecisionDiagram() {
    // Q_ASK and B_JOIN each have a second parent, so a side button stands above each of them.
    const arrowLines = [
        "  B_TOP --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES --> B_JOIN",
        "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
        "  B_SIDE --> B_JOIN",
        "  B_OTHER --> Q_ASK",
    ];
    return ["flowchart TD", ...getDecisionDiagramBlockLines(), ...arrowLines].join("\n");
}

async function openDecisionDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-row-gaps-decision.mmd', ${JSON.stringify(getDecisionDiagram())})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_TOP-\"]') !== null");
    await dispatchMouseClickOnNode("B_TOP");
    await waitForExpression("document.querySelector('#phoneFooter .phone-side-badge') !== null");
    await waitForTwoFrames();
}

function assertTwoToThreePixels(space: number) {
    assert.ok(space >= 2, String(space));
    assert.ok(space <= 3, String(space));
}

async function assertButtonAboveOpenDecisionInBottomPartIsTwoToThreePixelsAboveIt() {
    await openDecisionDiagram();
    assertTwoToThreePixels(await executeExpression<number>("document.querySelector('#phoneFooter .phone-question').getBoundingClientRect().top - document.querySelector('#phoneFooter .phone-side-badge').getBoundingClientRect().bottom"));
}

async function assertButtonUnderAnsweredDecisionIsTwoToThreePixelsUnderItsChoices() {
    await openDecisionDiagram();
    await executeExpression("document.querySelector('#phoneDiagram .phone-choice[data-node-id=\"Q_CHOICE_ASK_YES\"]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_JOIN\"]') !== null");
    await waitForTwoFrames();
    assertTwoToThreePixels(await executeExpression<number>(`(() => {
        const choicesBottom = Math.max(...[...document.querySelectorAll('#phoneDiagram .phone-decision-past .phone-choice')].map((choice) => choice.getBoundingClientRect().bottom));
        const buttons = [...document.querySelectorAll('#phoneDiagram .phone-side-badge')];
        return buttons.at(-1).getBoundingClientRect().top - choicesBottom;
    })()`));
}

async function assertBlockNextToButtonRowKeepsItsOwnHeight() {
    await openRowDiagram();
    const heights = await executeExpression<number[]>("[...document.querySelectorAll('#phoneDiagram .phone-block')].map((block) => block.getBoundingClientRect().height)");
    assert.equal(new Set(heights).size, 1, JSON.stringify(heights));
}

async function assertRowWithDownArrowIsOnlyAsTallAsItsButtonAndTheSpaceAroundIt() {
    await openRowDiagram();
    // Only the rows of side paths have the long arrow at the left.
    const rows = await executeExpression<{ row: number; button: number }[]>(`[...document.querySelectorAll('#phoneDiagram .phone-merge-area')].map((area) => ({
        row: area.getBoundingClientRect().height, button: area.querySelector('.phone-side-badge').getBoundingClientRect().height }))`);
    assert.equal(rows.length, 2);
    for (const { row, button } of rows)
        assert.ok(row <= button + 6, JSON.stringify(rows));
}

function registerPhoneRowGapsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_each_button_between_two_blocks_has_2_to_3_pixels_above_and_below_it", assertEachButtonBetweenTwoBlocksHasTwoToThreePixelsAboveAndBelow);
    test("test_the_button_above_the_open_decision_in_the_bottom_part_is_2_to_3_pixels_above_it", assertButtonAboveOpenDecisionInBottomPartIsTwoToThreePixelsAboveIt);
    test("test_the_button_under_an_answered_decision_is_2_to_3_pixels_under_its_choices", assertButtonUnderAnsweredDecisionIsTwoToThreePixelsUnderItsChoices);
    test("test_a_block_next_to_a_button_row_keeps_its_own_height", assertBlockNextToButtonRowKeepsItsOwnHeight);
    test("test_the_row_with_a_down_arrow_is_only_as_tall_as_its_button_and_the_space_around_it", assertRowWithDownArrowIsOnlyAsTallAsItsButtonAndTheSpaceAroundIt);
}

describe("phone row gaps", registerPhoneRowGapsTests);
