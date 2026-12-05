import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
// import { triggerInspectorAction } from "../../inspector-helpers.ts";
import { selectDestination, triggerInspectorAction } from "../../inspector-helpers.ts";
import { dispatchClickOnActionMenuItemByText, triggerRightClickOnNodeWithMouse } from "../../action-menu-helpers.ts";

function buildTallChain(): string {
    const lines: string[] = ['flowchart TD'];
    for (let blockNumber = 1; blockNumber <= 14; blockNumber++) {
        lines.push(`  B_${blockNumber}["Block ${blockNumber}"]`);
    }
    for (let blockNumber = 1; blockNumber <= 13; blockNumber++) {
        lines.push(`  B_${blockNumber} --> B_${blockNumber + 1}`);
    }
    return lines.join('\n');
}

async function measureVerticalOffsetFromPaneCenter(id: string): Promise<number> {
    return executeExpression(`(() => {
    const pane = document.getElementById('output').getBoundingClientRect();
    const node = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
    return Math.abs(node.top + node.height / 2 - (pane.top + pane.height / 2));
  })()`);
}

async function selectMiddleBlockAndScrollToTop() {
    await resetEditorFixture();
    await setEditorSource(buildTallChain());
    await dispatchNodeClick('B_7');
    await executeExpression("document.getElementById('output').scrollTop = 0");
}

async function assertInsertStaticBlockAfterCentersTheNewBlockInTheViewport() {
    // Scenario: the new block is far from the top of the pane; the pane scrolls it to the center.
    await selectMiddleBlockAndScrollToTop();
    await triggerInspectorAction('insert-static-after');
    // await waitMilliseconds(500);
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_NEW_1') < 5);
}

async function assertAddDecisionBlockAfterCentersTheNewDecisionInTheViewport() {
    await selectMiddleBlockAndScrollToTop();
    // await triggerInspectorAction('add-decision-after');
    await selectDestination('new-decision');
    // await waitMilliseconds(500);
    assert.ok(await measureVerticalOffsetFromPaneCenter('Q_NEW_1') < 5);
}

async function assertInsertDecisionAndLeadingChoiceBeforeCentersTheNewDecisionInTheViewport() {
    await selectMiddleBlockAndScrollToTop();
    await triggerInspectorAction('insert-decision-before');
    // await waitMilliseconds(500);
    assert.ok(await measureVerticalOffsetFromPaneCenter('Q_NEW_1') < 5);
}

async function assertTheAddLeadingBlockMenuItemCentersTheNewBlockInTheViewport() {
    // Scenario: the right-click is on the last block; the new block is out of view.
    await resetEditorFixture();
    await setEditorSource(buildTallChain());
    await triggerRightClickOnNodeWithMouse('B_14');
    await dispatchClickOnActionMenuItemByText('Add Leading Block');
    const offset = await measureVerticalOffsetFromPaneCenter('B_NEW_1');
    assert.ok(offset < 5, `offset ${offset}`);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_static_block_after_centers_the_new_block_in_the_viewport', assertInsertStaticBlockAfterCentersTheNewBlockInTheViewport);
    test('test_add_decision_block_after_centers_the_new_decision_in_the_viewport', assertAddDecisionBlockAfterCentersTheNewDecisionInTheViewport);
    test('test_insert_decision_and_leading_choice_before_centers_the_new_decision_in_the_viewport', assertInsertDecisionAndLeadingChoiceBeforeCentersTheNewDecisionInTheViewport);
    test('test_the_add_leading_block_menu_item_centers_the_new_block_in_the_viewport', assertTheAddLeadingBlockMenuItemCentersTheNewBlockInTheViewport);
}

if (import.meta.main) {
    main();
}
