import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const SOURCE = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';

interface Box { left: number; right: number; top: number; bottom: number; width: number; height: number }

async function selectBlockInWideWindow(nodeId: string | null) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    await selectEditorNode(nodeId);
}

async function measureBox(elementId: string): Promise<Box> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify(document.getElementById('${elementId}').getBoundingClientRect())`)) as Box;
}

test("test_the_header_walk_back_button_shows_text_to_the_right_of_the_decisions_control", async () => {
    await selectBlockInWideWindow("B_B");
    // Step: the button is in the header, shows its words, and keeps the tooltip.
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').closest('#header') !== null"), true);
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').textContent.trim()"), "Walk back");
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').title.startsWith('Walk back: select the node that comes before')"), true);
    // Step: the button is on the line of the Decisions counter, to its right.
    const counter = await measureBox("decisionCounter");
    const button = await measureBox("walkBackBtn");
    assert.ok(button.width > 0);
    assert.ok(button.left >= counter.right, `button left ${button.left}, counter right ${counter.right}`);
    assert.ok(button.top < counter.bottom && button.bottom > counter.top);
});

test("test_a_mouse_click_on_the_header_walk_back_button_selects_the_block_before", async () => {
    await selectBlockInWideWindow("B_B");
    const button = await measureBox("walkBackBtn");
    const point = { x: button.left + button.width / 2, y: button.top + button.height / 2, button: "left", clickCount: 1 };
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point });
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
});

test("test_with_no_selected_block_the_header_walk_back_button_is_disabled_and_does_not_move", async () => {
    await selectBlockInWideWindow("B_B");
    const withSelection = await measureBox("walkBackBtn");
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').disabled"), false);
    await selectEditorNode(null);
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').disabled"), true);
    assert.deepEqual(await measureBox("walkBackBtn"), withSelection);
});

// The last row of the inspector has nothing under it now, so each of its lists must still be fully reachable.
for (const [openList, listId] of [["classPickerBtn.click()", "classPickerList"], ["destinationInput.focus(), destinationInput.click()", "destinationList"]] as const) {
    test(`test_the_open_${listId}_is_on_screen_and_not_covered`, async () => {
        await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
        await resetEditorFixture();
        await setEditorSource('flowchart TD\n  Q_ASK{"Ask?"}\n  Q_CHOICE_ASK_YES["yes"]\n  B_END["end"]\n  Q_ASK --> Q_CHOICE_ASK_YES');
        await selectEditorNode("Q_CHOICE_ASK_YES");
        await executeExpression(`(${openList}, true)`);
        const measured = await executeExpression<{ height: number; isOnScreen: boolean; isTopmost: boolean }>(`(() => {
            const list = document.getElementById('${listId}');
            const box = list.getBoundingClientRect();
            const isTopmost = [box.top + 3, box.bottom - 3].every((y) => list.contains(document.elementFromPoint(box.left + box.width / 2, y)));
            return { height: box.height, isOnScreen: box.top >= 0 && box.bottom <= window.innerHeight, isTopmost };
        })()`);
        assert.ok(measured.height > 0, "the list is not open");
        assert.deepEqual([measured.isOnScreen, measured.isTopmost], [true, true], JSON.stringify(measured));
    });
}

test("test_the_node_inspector_holds_no_walk_back_button_and_no_empty_row", async () => {
    await selectBlockInWideWindow("B_B");
    const inspector = await measureBox("nodeInspector");
    console.log(`MEASURED inspector height: ${inspector.height}, row height: ${(await measureBox("nodeInspectorButtonsRow")).height}`);
    assert.equal(await executeExpression("document.querySelector('#nodeInspector [aria-label=\"Walk back\"], #nodeInspector #walkBackBtn')"), null);
    assert.equal((await measureBox("nodeInspectorButtonsRow")).height, 0);
    // Step: the Class row is the last row, so only the padding of the panel is below it.
    const lastRow = await measureBox("classPickerBtn");
    assert.ok(inspector.bottom - lastRow.bottom <= 20, `empty space below the last row: ${inspector.bottom - lastRow.bottom}px`);
});
