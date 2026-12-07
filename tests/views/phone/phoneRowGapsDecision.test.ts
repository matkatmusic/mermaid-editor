import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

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

function registerPhoneRowGapsDecisionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_button_above_the_open_decision_in_the_bottom_part_is_2_to_3_pixels_above_it", assertButtonAboveOpenDecisionInBottomPartIsTwoToThreePixelsAboveIt);
    test("test_the_button_under_an_answered_decision_is_2_to_3_pixels_under_its_choices", assertButtonUnderAnsweredDecisionIsTwoToThreePixelsUnderItsChoices);
}

describe("phone row gaps decision", registerPhoneRowGapsDecisionTests);
