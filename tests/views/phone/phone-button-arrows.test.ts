import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// B_NOTE has a note, B_JOIN has a second parent, B_BOTH has both.
const DIAGRAM = [
    "flowchart TD",
    '  B_A["A"]',
    '  %% ==props==: {"blockId":"B_NOTE","note":"about the note block"}',
    '  B_NOTE["Note"]',
    '  B_JOIN["Join"]',
    '  %% ==props==: {"blockId":"B_BOTH","note":"about both"}',
    '  B_BOTH["Both"]',
    '  B_SIDE["Side"]',
    '  B_OTHER["Other"]',
    "  B_A --> B_NOTE --> B_JOIN --> B_BOTH",
    "  B_SIDE --> B_JOIN",
    "  B_OTHER --> B_BOTH",
    "",
].join("\n");
// A choice of the open decision has a note.
const CHOICE_DIAGRAM = ["flowchart TD", '  Q_ASK{"Ask?"}', '  %% ==props==: {"blockId":"Q_CHOICE_ASK_YES","note":"why yes"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', "  Q_ASK --> Q_CHOICE_ASK_YES", "  Q_ASK --> Q_CHOICE_ASK_NO", ""].join("\n");

const NOTE_BUTTON = "#phoneDiagram .phone-note-mark[data-note-of=\"B_NOTE\"]";
const SIDE_BUTTON = "#phoneDiagram .phone-side-badge:not(.phone-note-mark)";
const CHOICE_NOTE_BUTTON = "#phoneDiagram .phone-note-mark[data-note-of=\"Q_CHOICE_ASK_YES\"]";

type Arrow = { isVisible: boolean; gapToButton: number; reachToNode: number; buttonGap: number; color: string; text: string };

async function openDiagram(diagram: string, firstNodeId: string) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`showOpenedFile('/tmp/phone-button-arrows.mmd', ${JSON.stringify(diagram)})`);
    await waitForExpression(`document.querySelector('#phoneDiagram [data-node-id="${firstNodeId}"]') !== null`);
    await waitForTwoFrames();
}

async function clickButton(selector: string, expectedText: string) {
    await executeExpression(`document.querySelector('${selector}').click()`);
    await waitForExpression(`document.querySelector('${selector}').textContent === '${expectedText}'`);
    await waitForTwoFrames();
}

async function measureArrow(buttonSelector: string, nodeId: string) {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const button = document.querySelector('${buttonSelector}');
        const own = button.getBoundingClientRect();
        const arrow = button.querySelector('.phone-button-arrow');
        const box = arrow.getBoundingClientRect();
        const node = document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]').getBoundingClientRect();
        return {
            isVisible: arrow.checkVisibility() && box.width > 0 && box.height > 0,
            gapToButton: own.left - box.right,
            reachToNode: node.top - box.bottom,
            buttonGap: node.top - own.bottom,
            color: getComputedStyle(arrow).borderTopColor,
            text: button.textContent,
        };
    })())`)) as Arrow;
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

test("test_the_closed_note_button_stands_above_its_block_with_an_arrow", async () => {
    await openDiagram(DIAGRAM, "B_NOTE");
    await assertArrowPointsAtNode(NOTE_BUTTON, "B_NOTE", "note");
});

test("test_the_closed_side_path_button_has_an_arrow_to_its_block", async () => {
    await openDiagram(DIAGRAM, "B_JOIN");
    await assertArrowPointsAtNode(SIDE_BUTTON, "B_JOIN", "(1)");
});

test("test_an_opened_note_shows_above_its_hide_button_and_the_arrow_reaches_the_block", async () => {
    await openDiagram(DIAGRAM, "B_NOTE");
    await clickButton(NOTE_BUTTON, "hide");
    assert.equal(await readClassAboveButton(NOTE_BUTTON), "phone-note");
    await assertArrowPointsAtNode(NOTE_BUTTON, "B_NOTE", "hide");
});

test("test_an_opened_side_path_shows_above_its_hide_button_with_no_second_arrow", async () => {
    await openDiagram(DIAGRAM, "B_JOIN");
    await clickButton(SIDE_BUTTON, "hide");
    assert.equal(await readClassAboveButton(SIDE_BUTTON), "phone-side-path");
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram .phone-side-path').lastElementChild.checkVisibility()"), false);
    await assertArrowPointsAtNode(SIDE_BUTTON, "B_JOIN", "hide");
});

test("test_a_block_with_a_note_and_a_side_path_has_both_buttons_in_one_row", async () => {
    await openDiagram(DIAGRAM, "B_BOTH");
    const readRow = () => executeExpression<string>("document.querySelector('#phoneDiagram .phone-note-mark[data-note-of=\"B_BOTH\"]').parentElement.textContent");
    assert.equal(await readRow(), "(1)note");
    await assertArrowPointsAtNode("#phoneDiagram .phone-note-mark[data-note-of=\"B_BOTH\"]", "B_BOTH", "note");
});

test("test_the_note_button_of_a_choice_stands_above_the_choice_with_an_arrow", async () => {
    await openDiagram(CHOICE_DIAGRAM, "Q_ASK");
    await assertArrowPointsAtNode(CHOICE_NOTE_BUTTON, "Q_CHOICE_ASK_YES", "note");
    const bottoms = await executeExpression<number[]>("[...document.querySelectorAll('#phoneDiagram .phone-choice')].map((choice) => choice.getBoundingClientRect().bottom)");
    assert.ok(Math.abs(bottoms[0]! - bottoms[1]!) <= 1, JSON.stringify(bottoms));
});

// A side path of two blocks; the second one has a note.
const LONG_SIDE_PATH_DIAGRAM = ["flowchart TD", '  B_A["A"]', '  B_JOIN["Join"]', '  B_FIRST["First"]', '  %% ==props==: {"blockId":"B_SECOND","note":"about second"}', '  B_SECOND["Second"]', "  B_A --> B_JOIN", "  B_FIRST --> B_SECOND --> B_JOIN", ""].join("\n");

test("test_the_note_button_inside_a_side_path_stands_directly_above_its_block", async () => {
    await openDiagram(LONG_SIDE_PATH_DIAGRAM, "B_JOIN");
    await clickButton(SIDE_BUTTON, "hide");
    await assertArrowPointsAtNode("#phoneDiagram .phone-note-mark[data-note-of=\"B_SECOND\"]", "B_SECOND", "note");
});

// A passed decision with a note.
const PASSED_DIAGRAM = ["flowchart TD", '  %% ==props==: {"blockId":"Q_ASK","note":"wait"}', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_END["End"]', "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END", "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END", ""].join("\n");

for (const [settingName, isDark, color] of [["dark", true, "rgb(230, 230, 230)"], ["light", false, "rgb(0, 0, 0)"]] as const) {
    // The arrow of this button lies on the phone background, not on the mask.
    test(`test_the_note_arrow_of_a_passed_decision_has_the_text_color_of_the_${settingName}_setting`, async () => {
        await openDiagram(PASSED_DIAGRAM, "Q_ASK");
        await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_ASK_YES\"]').click()");
        await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null");
        await executeExpression(`document.body.classList.toggle('dark', ${isDark})`);
        assert.equal((await measureArrow("#phoneDiagram .phone-note-mark[data-note-of=\"Q_ASK\"]", "Q_ASK")).color, color);
    });

    test(`test_the_button_arrow_has_the_text_color_of_the_${settingName}_setting`, async () => {
        await openDiagram(DIAGRAM, "B_NOTE");
        await executeExpression(`document.body.classList.toggle('dark', ${isDark})`);
        assert.equal((await measureArrow(NOTE_BUTTON, "B_NOTE")).color, color);
    });
}
