import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function getDiagram() {
    // B_NOTE has a note, B_JOIN has a second parent, B_BOTH has both.
    return [
        "flowchart TD", '  B_A["A"]', '  %% ==props==: {"blockId":"B_NOTE","note":"about the note block"}', '  B_NOTE["Note"]', '  B_JOIN["Join"]',
        '  %% ==props==: {"blockId":"B_BOTH","note":"about both"}', '  B_BOTH["Both"]', '  B_SIDE["Side"]', '  B_OTHER["Other"]',
        "  B_A --> B_NOTE --> B_JOIN --> B_BOTH", "  B_SIDE --> B_JOIN", "  B_OTHER --> B_BOTH", "",
    ].join("\n");
}

function getChoiceDiagram() {
    // A choice of the open decision has a note.
    return ["flowchart TD", '  Q_ASK{"Ask?"}', '  %% ==props==: {"blockId":"Q_CHOICE_ASK_YES","note":"why yes"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', "  Q_ASK --> Q_CHOICE_ASK_YES", "  Q_ASK --> Q_CHOICE_ASK_NO", ""].join("\n");
}

function getLongSidePathDiagram() {
    // A side path of two blocks; the second one has a note.
    return ["flowchart TD", '  B_A["A"]', '  B_JOIN["Join"]', '  B_FIRST["First"]', '  %% ==props==: {"blockId":"B_SECOND","note":"about second"}', '  B_SECOND["Second"]', "  B_A --> B_JOIN", "  B_FIRST --> B_SECOND --> B_JOIN", ""].join("\n");
}

function getPassedDiagram() {
    // A passed decision with a note.
    return ["flowchart TD", '  %% ==props==: {"blockId":"Q_ASK","note":"wait"}', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_END["End"]', "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END", "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END", ""].join("\n");
}

function getNoteButtonSelector() {
    return "#phoneDiagram .phone-note-mark[data-note-of=\"B_NOTE\"]";
}

function getSideButtonSelector() {
    return "#phoneDiagram .phone-side-badge:not(.phone-note-mark)";
}

function getChoiceNoteButtonSelector() {
    return "#phoneDiagram .phone-note-mark[data-note-of=\"Q_CHOICE_ASK_YES\"]";
}

interface Arrow { isVisible: boolean; gapToButton: number; reachToNode: number; buttonGap: number; color: string; text: string }

async function openDiagram(diagram: string, firstNodeId: string) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-button-arrows.mmd', ${JSON.stringify(diagram)})`);
    await waitForExpression(`document.querySelector('#phoneDiagram [data-node-id="${firstNodeId}"]') !== null`);
    await waitForTwoFrames();
}

async function toggleButton(selector: string, expectedText: string) {
    await executeExpression(`document.querySelector('${selector}').click()`);
    await waitForExpression(`document.querySelector('${selector}').textContent === '${expectedText}'`);
    await waitForTwoFrames();
}

function buildMeasureArrowExpression(buttonSelector: string, nodeId: string) {
    return `JSON.stringify((() => {
        const button = document.querySelector('${buttonSelector}');
        const own = button.getBoundingClientRect();
        const arrow = button.querySelector('.phone-button-arrow');
        const box = arrow.getBoundingClientRect();
        const node = document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]').getBoundingClientRect();
        return {
            isVisible: arrow.checkVisibility() && box.width > 0 && box.height > 0, gapToButton: own.left - box.right, reachToNode: node.top - box.bottom,
            buttonGap: node.top - own.bottom, color: getComputedStyle(arrow).borderTopColor, text: button.textContent,
        };
    })())`;
}

async function measureArrow(buttonSelector: string, nodeId: string) {
    const arrowJson = await executeExpression<string>(buildMeasureArrowExpression(buttonSelector, nodeId));
    return JSON.parse(arrowJson) as Arrow;
}

async function assertArrowPointsAtNode(buttonSelector: string, nodeId: string, text: string) {
    const arrow = await measureArrow(buttonSelector, nodeId);
    const message = JSON.stringify(arrow);
    assert.equal(arrow.isVisible, true, message);
    assert.ok(arrow.gapToButton >= 0 && arrow.gapToButton <= 3, message);
    assert.ok(Math.abs(arrow.reachToNode) <= 2, message);
    assert.ok(arrow.buttonGap >= 1.9 && arrow.buttonGap <= 3.1, message);
    assert.equal(arrow.text, text, message);
}

// The element drawn right above the row of a button.
function readClassAboveButton(buttonSelector: string) {
    return executeExpression<string>(`document.querySelector('${buttonSelector}').parentElement.previousElementSibling?.className ?? ''`);
}

function readBothButtonsRowText() {
    return executeExpression<string>("document.querySelector('#phoneDiagram .phone-note-mark[data-note-of=\"B_BOTH\"]').parentElement.textContent");
}

async function assertClosedNoteButtonStandsAboveItsBlockWithAnArrow() {
    await openDiagram(getDiagram(), "B_NOTE");
    await assertArrowPointsAtNode(getNoteButtonSelector(), "B_NOTE", "note");
}

async function assertClosedSidePathButtonHasAnArrowToItsBlock() {
    await openDiagram(getDiagram(), "B_JOIN");
    await assertArrowPointsAtNode(getSideButtonSelector(), "B_JOIN", "(1)");
}

async function assertOpenedNoteShowsAboveItsHideButtonAndArrowReachesBlock() {
    await openDiagram(getDiagram(), "B_NOTE");
    await toggleButton(getNoteButtonSelector(), "hide");
    assert.equal(await readClassAboveButton(getNoteButtonSelector()), "phone-note");
    await assertArrowPointsAtNode(getNoteButtonSelector(), "B_NOTE", "hide");
}

async function assertOpenedSidePathShowsAboveItsHideButtonWithNoSecondArrow() {
    await openDiagram(getDiagram(), "B_JOIN");
    await toggleButton(getSideButtonSelector(), "hide");
    assert.equal(await readClassAboveButton(getSideButtonSelector()), "phone-side-path");
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram .phone-side-path').lastElementChild.checkVisibility()"), false);
    await assertArrowPointsAtNode(getSideButtonSelector(), "B_JOIN", "hide");
}

async function assertBlockWithNoteAndSidePathHasBothButtonsInOneRow() {
    await openDiagram(getDiagram(), "B_BOTH");
    assert.equal(await readBothButtonsRowText(), "(1)note");
    await assertArrowPointsAtNode("#phoneDiagram .phone-note-mark[data-note-of=\"B_BOTH\"]", "B_BOTH", "note");
}

async function assertChoiceNoteButtonStandsAboveTheChoiceWithAnArrow() {
    await openDiagram(getChoiceDiagram(), "Q_ASK");
    await assertArrowPointsAtNode(getChoiceNoteButtonSelector(), "Q_CHOICE_ASK_YES", "note");
    const bottoms = await executeExpression<number[]>("[...document.querySelectorAll('#phoneDiagram .phone-choice')].map((choice) => choice.getBoundingClientRect().bottom)");
    assert.ok(Math.abs(bottoms[0]! - bottoms[1]!) <= 1, JSON.stringify(bottoms));
}

async function assertNoteButtonInsideSidePathStandsDirectlyAboveItsBlock() {
    await openDiagram(getLongSidePathDiagram(), "B_JOIN");
    await toggleButton(getSideButtonSelector(), "hide");
    await assertArrowPointsAtNode("#phoneDiagram .phone-note-mark[data-note-of=\"B_SECOND\"]", "B_SECOND", "note");
}

async function assertPassedDecisionNoteArrowColor(isDark: boolean, color: string) {
    // The arrow of this button lies on the phone background, not on the mask.
    await openDiagram(getPassedDiagram(), "Q_ASK");
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_ASK_YES\"]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null");
    await executeExpression(`document.body.classList.toggle('dark', ${isDark})`);
    assert.equal((await measureArrow("#phoneDiagram .phone-note-mark[data-note-of=\"Q_ASK\"]", "Q_ASK")).color, color);
}

async function assertButtonArrowColor(isDark: boolean, color: string) {
    await openDiagram(getDiagram(), "B_NOTE");
    await executeExpression(`document.body.classList.toggle('dark', ${isDark})`);
    assert.equal((await measureArrow(getNoteButtonSelector(), "B_NOTE")).color, color);
}

function getArrowColorSettings() {
    return [["dark", true, "rgb(230, 230, 230)"], ["light", false, "rgb(0, 0, 0)"]] as const;
}

function registerArrowColorTests(settingName: string, isDark: boolean, color: string) {
    async function executePassedDecisionCase() {
        await assertPassedDecisionNoteArrowColor(isDark, color);
    }
    async function executeButtonArrowCase() {
        await assertButtonArrowColor(isDark, color);
    }
    test(`test_the_note_arrow_of_a_passed_decision_has_the_text_color_of_the_${settingName}_setting`, executePassedDecisionCase);
    test(`test_the_button_arrow_has_the_text_color_of_the_${settingName}_setting`, executeButtonArrowCase);
}

function registerPhoneButtonArrowsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_closed_note_button_stands_above_its_block_with_an_arrow", assertClosedNoteButtonStandsAboveItsBlockWithAnArrow);
    test("test_the_closed_side_path_button_has_an_arrow_to_its_block", assertClosedSidePathButtonHasAnArrowToItsBlock);
    test("test_an_opened_note_shows_above_its_hide_button_and_the_arrow_reaches_the_block", assertOpenedNoteShowsAboveItsHideButtonAndArrowReachesBlock);
    test("test_an_opened_side_path_shows_above_its_hide_button_with_no_second_arrow", assertOpenedSidePathShowsAboveItsHideButtonWithNoSecondArrow);
    test("test_a_block_with_a_note_and_a_side_path_has_both_buttons_in_one_row", assertBlockWithNoteAndSidePathHasBothButtonsInOneRow);
    test("test_the_note_button_of_a_choice_stands_above_the_choice_with_an_arrow", assertChoiceNoteButtonStandsAboveTheChoiceWithAnArrow);
    test("test_the_note_button_inside_a_side_path_stands_directly_above_its_block", assertNoteButtonInsideSidePathStandsDirectlyAboveItsBlock);
    for (const [settingName, isDark, color] of getArrowColorSettings()) {
        registerArrowColorTests(settingName, isDark, color);
    }
}

describe("phoneButtonArrows", registerPhoneButtonArrowsTests);
