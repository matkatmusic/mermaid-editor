import { describe, test } from "node:test";
import assert from "node:assert/strict";
// import { send, executeExpression, waitMilliseconds } from "../../cdp.ts";
// import { send, executeExpression, executeAndWaitForRender, executeAndWaitForScrollEnd } from "../../cdp.ts";
import { send, executeExpression, executeAndWaitForRender, executeAndWaitForScrollEnd, waitMilliseconds } from "../../cdp.ts";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { getHighlightedNodeIds } from "../../real-input.ts";

function getClickedBlockId(): string {
    return "B_STEP_20";
}

function getCenterTolerancePixels(): number {
    return 20;
}

function buildLongChainDiagram(): string {
    const lines = ["flowchart TD"];
    for (let stepNumber = 1; stepNumber <= 40; stepNumber++) {
        lines.push(`  B_STEP_${stepNumber}["Step ${stepNumber}"]`);
    }
    for (let stepNumber = 1; stepNumber < 40; stepNumber++) {
        lines.push(`  B_STEP_${stepNumber} --> B_STEP_${stepNumber + 1}`);
    }
    lines.push("");
    return lines.join("\n");
}

async function openLongChainDiagram() {
    await resetEditorFixture();
    await executeExpression(`renderOpenedFile('/tmp/phone-block-click-center.mmd', ${JSON.stringify(buildLongChainDiagram())})`);
    // await waitMilliseconds(1000);
}

async function moveMainViewToTop() {
    await executeExpression("(() => { const outputBox = document.getElementById('output'); outputBox.scrollTo({ left: 0, top: 0, behavior: 'instant' }); })()");
    // await waitMilliseconds(300);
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

async function executePhoneRowMouseClickAndWaitForScrollEnd(id: string) {
    const clickRecord: { phoneViewBefore?: Awaited<ReturnType<typeof measurePhoneView>> } = {};
    async function saveClickedPhoneView() {
        clickRecord.phoneViewBefore = await executePhoneRowMouseClick(id);
    }
    await executeAndWaitForScrollEnd("#output", saveClickedPhoneView);
    return clickRecord.phoneViewBefore;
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

async function openLongChainWithBlockOffCenter() {
    await openLongChainDiagram();
    await moveMainViewToTop();
    // The block starts far from the center of the main view.
    const offsetBefore = await measureCenterOffsetBetweenBlockAndMainView(getClickedBlockId());
    assert.ok(Math.abs(offsetBefore.vertical) > 200, `block must start off center, vertical offset was ${offsetBefore.vertical}`);
    // assert.deepEqual(await getHighlightedNodeIds(), []);
    // The load selects the first starting block.
    assert.deepEqual(await getHighlightedNodeIds(), ["B_STEP_1"]);
}

async function assertClickedBlockIsCenteredInMainView() {
    // The block center is within tolerance of the main view center.
    const offsetAfter = await measureCenterOffsetBetweenBlockAndMainView(getClickedBlockId());
    assert.ok(Math.abs(offsetAfter.horizontal) <= getCenterTolerancePixels(), `horizontal offset was ${offsetAfter.horizontal}`);
    assert.ok(Math.abs(offsetAfter.vertical) <= getCenterTolerancePixels(), `vertical offset was ${offsetAfter.vertical}`);
}

async function assertClickedBlockIsSelectedAndInspected() {
    // The clicked block is now the one selected block, and the Node inspector shows it.
    assert.deepEqual(await getHighlightedNodeIds(), [getClickedBlockId()]);
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), getClickedBlockId());
    assert.ok(getClickedBlockId().includes(await executeExpression("document.getElementById('nodeNameInput').value")));
}

async function assertClickingAPhoneBlockRowCentersThatBlock() {
    // Scenario: scroll the main view away from B_STEP_20, then click its phone row to center it.
    await openLongChainWithBlockOffCenter();
    // Click the phone row with a real mouse, then wait for the smooth scroll to end.
    // const phoneViewBefore = await clickPhoneRowWithMouse(CLICKED_BLOCK_ID);
    // await waitMilliseconds(1500);
    const phoneViewBefore = await executePhoneRowMouseClickAndWaitForScrollEnd(getClickedBlockId());
    await assertClickedBlockIsCenteredInMainView();
    await assertClickedBlockIsSelectedAndInspected();
    // The Phone view has the same rows, and the clicked row did not move.
    assert.deepEqual(await measurePhoneView(getClickedBlockId()), phoneViewBefore);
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

async function assertClickingAPhoneBlockRowScrollsMainViewBackUpToCenterThatBlock() {
    // Scenario: scroll to the bottom, then click the B_STEP_20 phone row to scroll back up.
    await openLongChainDiagram();
    await moveMainViewToBottom();
    const offsetBefore = await measureCenterOffsetBetweenBlockAndMainView(getClickedBlockId());
    assert.ok(offsetBefore.vertical < -200, `block must start above the center, vertical offset was ${offsetBefore.vertical}`);
    // await clickPhoneRowWithMouse(CLICKED_BLOCK_ID);
    // await waitMilliseconds(1500);
    await executePhoneRowMouseClickAndWaitForScrollEnd(getClickedBlockId());
    const offsetAfter = await measureCenterOffsetBetweenBlockAndMainView(getClickedBlockId());
    assert.ok(Math.abs(offsetAfter.vertical) <= getCenterTolerancePixels(), `vertical offset was ${offsetAfter.vertical}`);
}

function registerPhoneBlockClickCenterTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_phone_block_row_scrolls_the_main_view_to_center_that_block", assertClickingAPhoneBlockRowCentersThatBlock);
    test("test_clicking_the_chosen_choice_button_scrolls_the_main_view_to_center_and_select_that_choice", assertClickingTheChosenChoiceButtonCentersAndSelectsThatChoice);
    test("test_clicking_a_phone_block_row_scrolls_the_main_view_back_up_to_center_that_block", assertClickingAPhoneBlockRowScrollsMainViewBackUpToCenterThatBlock);
}

describe("phone block click center", registerPhoneBlockClickCenterTests);
