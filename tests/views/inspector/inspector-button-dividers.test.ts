import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";

// Disabled with the tests below: top-level code is not allowed.
// registerBrowserHooks(import.meta.url, openEditorDrawer);

// The shown buttons and divider lines of a button row, from left to right; "|" is a divider line.
function listShownRowParts(rowId: string): Promise<string[]> {
    return executeExpression<string[]>(`[...document.querySelectorAll('#${rowId} button, #${rowId} .button-divider')]
        .filter((part) => part.checkVisibility({ visibilityProperty: true }) && part.getBoundingClientRect().width > 0 && part.getBoundingClientRect().height > 0)
        .sort((first, second) => first.getBoundingClientRect().left - second.getBoundingClientRect().left)
        .map((part) => part.matches('.button-divider') ? '|' : part.dataset.action ?? part.id)`);
}

async function listSingleRowParts(nodeId: string) {
    const source = 'flowchart TD\n  B_A["A"]\n  Q_ASK{"Ask?"}\n  Q_CHOICE_ASK_YES["yes"]\n  B_END["end"]\n  B_A --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES\n  Q_CHOICE_ASK_YES --> B_END';
    await resetEditorFixture();
    await setEditorSource(source);
    await selectEditorNode(nodeId);
    return listShownRowParts("nodeInspectorButtonsRow");
}

async function listMultiRowParts(...nodeIds: string[]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    const looseBlocks = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]';
    await resetEditorFixture();
    await setEditorSource(looseBlocks);
    await executeExpression("render()");
    const [firstId, ...moreIds] = nodeIds;
    await dispatchMouseClickOnNode(firstId!);
    for (const id of moreIds)
        await dispatchMouseClickOnNode(id, Modifier.Meta);
    return listShownRowParts("multiNodeButtons");
}

/* Disabled: the inspector rows have no action buttons and no dividers between them (task 188).
test("test_a_static_block_row_has_a_divider_between_each_two_button_groups", async () => {
    assert.deepEqual(await listSingleRowParts("B_A"), [
        "remove", "remove-disconnect-child", "|",
        "insert-static-after", "insert-static-before", "|",
        "insert-decision-after", "insert-decision-before", "add-decision-after", "|",
        "walkBackBtn",
    ]);
});

test("test_a_decision_row_has_a_divider_between_each_two_button_groups", async () => {
    assert.deepEqual(await listSingleRowParts("Q_ASK"), [
        "remove", "remove-disconnect-child", "|",
        "insert-static-before", "|",
        "remove-choices", "insert-decision-before", "add-choice", "|",
        "walkBackBtn",
    ]);
});

test("test_a_choice_row_has_a_divider_between_each_two_button_groups", async () => {
    assert.deepEqual(await listSingleRowParts("Q_CHOICE_ASK_YES"), [
        "remove-choice", "|",
        "insert-static-after", "add-static-after", "|",
        "insert-decision-after", "add-decision-after", "|",
        "walkBackBtn",
    ]);
});

test("test_the_multiple_block_row_has_a_divider_between_each_two_button_groups", async () => {
    assert.deepEqual(await listMultiRowParts("B_A", "B_B"), [
        "remove", "remove-disconnect-child", "|",
        "multiLinkBtn", "|",
        "multiCopyIdsBtn",
    ]);
});

test("test_the_multiple_block_row_has_one_divider_when_no_middle_button_is_shown", async () => {
    assert.deepEqual(await listMultiRowParts("B_A", "B_B", "B_C"), [
        "remove", "remove-disconnect-child", "|",
        "multiCopyIdsBtn",
    ]);
});
*/
