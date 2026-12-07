import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { send, executeExpression, executeAndWaitForRender, executeAndWaitForScrollEnd, waitMilliseconds } from "../../cdp.ts";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { getHighlightedNodeIds } from "../../real-input.ts";

function getCenterTolerancePixels(): number {
    return 20;
}

async function moveMainViewToBottom() {
    await executeExpression("(() => { const outputBox = document.getElementById('output'); outputBox.scrollTo({ left: 0, top: outputBox.scrollHeight, behavior: 'instant' }); })()");
    // await waitMilliseconds(300);
}

async function measurePhoneView(id: string): Promise<{ rowIds: string[]; clickedRowTop: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify({
        rowIds: [...document.querySelectorAll('#phoneDiagram [data-node-id]')].map((row) => row.dataset.nodeId),
        clickedRowTop: document.querySelector('#phoneDiagram [data-node-id="${id}"]').getBoundingClientRect().top,
    })`));
}

// Clicks the phone row with the mouse; returns the Phone view from just before the click.
async function executePhoneRowMouseClick(id: string) {
    // const center = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const center: { x: number; y: number } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const row = document.querySelector('#phoneDiagram [data-node-id="${id}"]');
        row.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = row.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    const phoneViewBeforePress = await measurePhoneView(id);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    return phoneViewBeforePress;
}

async function executePhoneRowMouseClickAndWaitForRenderAndScrollEnd(id: string) {
    async function executeMouseClick() {
        await executePhoneRowMouseClick(id);
    }
    async function executeMouseClickAndWaitForRender() {
        await executeAndWaitForRender(executeMouseClick);
    }
    await executeAndWaitForScrollEnd("#output", executeMouseClickAndWaitForRender);
}

// async function measureCenterOffsetBetweenBlockAndMainView(id: string) {
async function measureCenterOffsetBetweenBlockAndMainView(id: string): Promise<{ horizontal: number; vertical: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const outputRect = document.getElementById('output').getBoundingClientRect();
        const nodeRect = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
        return {
            horizontal: (nodeRect.left + nodeRect.width / 2) - (outputRect.left + outputRect.width / 2),
            vertical: (nodeRect.top + nodeRect.height / 2) - (outputRect.top + outputRect.height / 2),
        };
    })())`));
}

function buildChoiceDiagram(choiceId: string): string {
    const lines = ["flowchart TD", '  B_START["Start"]', '  Q_ASK{"Ask?"}', `  ${choiceId}["Yes"]`, '  Q_CHOICE_ASK_NO["No"]', '  B_NO["No end"]'];
    for (let stepNumber = 1; stepNumber <= 40; stepNumber++)
        lines.push(`  B_STEP_${stepNumber}["Step ${stepNumber}"]`);
    lines.push("  B_START --> Q_ASK", `  Q_ASK --> ${choiceId} --> B_STEP_1`, "  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO");
    for (let stepNumber = 1; stepNumber < 40; stepNumber++)
        lines.push(`  B_STEP_${stepNumber} --> B_STEP_${stepNumber + 1}`);
    lines.push("");
    return lines.join("\n");
}

async function openChoiceDiagramAndAnswerDecision(choiceId: string) {
    await resetEditorFixture();
    await executeExpression(`renderOpenedFile('/tmp/phone-chosen-choice-click.mmd', ${JSON.stringify(buildChoiceDiagram(choiceId))})`);
    // await waitMilliseconds(1000);
    // Answer the decision with a real click on the choice button.
    // await clickPhoneRowWithMouse(choiceId);
    // await waitMilliseconds(1500);
    await executePhoneRowMouseClickAndWaitForRenderAndScrollEnd(choiceId);
    assert.equal(await executeExpression(`document.querySelectorAll('#phoneDiagram .phone-choice-chosen[data-node-id="${choiceId}"]').length`), 1);
}

async function assertChoiceStartsOffCenterAfterScrollingToBottom(choiceId: string) {
    // Scroll the main view to the bottom, so the choice is off center.
    await moveMainViewToBottom();
    const offsetBefore = await measureCenterOffsetBetweenBlockAndMainView(choiceId);
    assert.ok(Math.abs(offsetBefore.vertical) > 200, `choice must start off center, vertical offset was ${offsetBefore.vertical}`);
}

async function assertChoiceIsCenteredAndStillChosen(choiceId: string) {
    // The choice is centered in the main view and is the one selected node.
    const offsetAfter = await measureCenterOffsetBetweenBlockAndMainView(choiceId);
    assert.ok(Math.abs(offsetAfter.vertical) <= getCenterTolerancePixels(), `vertical offset was ${offsetAfter.vertical}`);
    assert.deepEqual(await getHighlightedNodeIds(), [choiceId]);
    // The click did not answer the decision again: the chosen button is still there.
    assert.equal(await executeExpression(`document.querySelectorAll('#phoneDiagram .phone-choice-chosen[data-node-id="${choiceId}"]').length`), 1);
}

async function assertClickingTheChosenChoiceButtonCentersAndSelectsThatChoice() {
    // Scenario: answer one decision, scroll the main view away, then click the chosen button to select it.
    const choiceId = "Q_CHOICE_ASK_YES";
    await openChoiceDiagramAndAnswerDecision(choiceId);
    await assertChoiceStartsOffCenterAfterScrollingToBottom(choiceId);
    // Click the green chosen button with a real mouse.
    await executePhoneRowMouseClick(choiceId);
    await waitMilliseconds(1500);
    // await executeAndWaitForScrollEnd('#output', () => clickPhoneRowWithMouse(choiceId));
    await assertChoiceIsCenteredAndStillChosen(choiceId);
}

function registerPhoneBlockClickCenterChosenChoiceTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_the_chosen_choice_button_scrolls_the_main_view_to_center_and_select_that_choice", assertClickingTheChosenChoiceButtonCentersAndSelectsThatChoice);
}

describe("phone block click center chosen choice", registerPhoneBlockClickCenterChosenChoiceTests);
