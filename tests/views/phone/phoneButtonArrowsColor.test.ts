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

function getPassedDiagram() {
    // A passed decision with a note.
    return ["flowchart TD", '  %% ==props==: {"blockId":"Q_ASK","note":"wait"}', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_END["End"]', "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END", "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END", ""].join("\n");
}

function getNoteButtonSelector() {
    return "#phoneDiagram .phone-note-mark[data-note-of=\"B_NOTE\"]";
}

interface Arrow { isVisible: boolean; gapToButton: number; reachToNode: number; buttonGap: number; color: string; text: string }

async function openDiagram(diagram: string, firstNodeId: string) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-button-arrows.mmd', ${JSON.stringify(diagram)})`);
    await waitForExpression(`document.querySelector('#phoneDiagram [data-node-id="${firstNodeId}"]') !== null`);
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

function registerPhoneButtonArrowsColorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const [settingName, isDark, color] of getArrowColorSettings()) {
        registerArrowColorTests(settingName, isDark, color);
    }
}

describe("phoneButtonArrows color", registerPhoneButtonArrowsColorTests);
