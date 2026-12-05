import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { selectChoiceAndMeasure } from "./inspector-layout-helpers.ts";

type Measured = Awaited<ReturnType<typeof selectChoiceAndMeasure>>;

async function setDrawerState(drawerState: string) {
    await resetEditorFixture();
    const isClosed = await executeExpression("document.getElementById('drawer').classList.contains('closed')");
    if (drawerState === "closed")
        await executeExpression("document.getElementById('drawer').classList.contains('closed') || document.getElementById('drawerToggle').click()");
    else if (isClosed)
        await executeExpression("document.getElementById('drawerToggle').click()");
    // await waitMilliseconds(300);
}

function assertLabelsShareOneFont(measured: Measured) {
    // The type row and the Node Name box use the same font as the other labels.
    assert.equal(measured.kindLabelFont, measured.nodeTextLabelFont);
    assert.equal(measured.parentFont, measured.nodeTextLabelFont);
}

function assertRow1EndsAboveRow2(measured: Measured) {
    // Row 1 (type row, Node Name box, checker line) ends above row 2.
    assert.ok(measured.nameCheck.bottom <= measured.textInput.top + 1, `row 1 bottom ${measured.nameCheck.bottom}px, row 2 top ${measured.textInput.top}px`);
    assert.ok(measured.kindRow.top < measured.nameInput.top);
}

function assertRow2HoldsNodeTextAndNotesSideBySide(measured: Measured) {
    // Row 2: Node text on the left, Notes on the right, same top and same height.
    assert.ok(measured.textInput.right <= measured.notesInput.left, `text right ${measured.textInput.right}px, notes left ${measured.notesInput.left}px`);
    assert.ok(Math.abs(measured.textInput.top - measured.notesInput.top) <= 2);
    assert.ok(Math.abs(measured.textInput.height - measured.notesInput.height) <= 2);
    assert.ok(measured.textInput.height >= 40, `text box ${measured.textInput.height}px is two lines high`);
}

function assertRow3HoldsClassAndDestinationBelowRow2(measured: Measured) {
    // Row 3: Class picker and Destination picker side by side, below row 2 and its helper text.
    const row2Bottom = Math.max(measured.textHint.bottom, measured.notesHint.bottom);
    assert.ok(row2Bottom <= measured.classPicker.top + 1, `row 2 bottom ${row2Bottom}px, row 3 top ${measured.classPicker.top}px`);
    assert.ok(measured.classPicker.right <= measured.destination.left);
    assert.ok(Math.abs(measured.classPicker.top - measured.destination.top) <= 12);
    // Task 193: row 4 (the buttons) is gone.
    // const row3Bottom = Math.max(measured.classPicker.bottom, measured.destination.bottom);
    // assert.ok(row3Bottom <= measured.firstAction.top + 1, `row 3 bottom ${row3Bottom}px, row 4 top ${measured.firstAction.top}px`);
}

async function assertInspectorRowsRunInOrder(drawerState: string) {
    await setDrawerState(drawerState);
    const measured = await selectChoiceAndMeasure();
    console.log(`MEASURED drawer ${drawerState}: ${JSON.stringify(measured)}`);
    assertLabelsShareOneFont(measured);
    assertRow1EndsAboveRow2(measured);
    assertRow2HoldsNodeTextAndNotesSideBySide(measured);
    assertRow3HoldsClassAndDestinationBelowRow2(measured);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const drawerState of ["open", "closed"]) {
        const assertRowsForThisDrawerState = () => assertInspectorRowsRunInOrder(drawerState);
        test(`test_inspector_rows_run_name_then_text_and_notes_then_class_and_destination_then_buttons_with_the_drawer_${drawerState}`, assertRowsForThisDrawerState);
    }
}

if (import.meta.main) {
    main();
}

/* Disabled: the inspector has no Remove button to sit on the line of (task 188).
test("test_walk_back_button_sits_on_the_remove_button_line_and_has_a_tooltip", async () => {
  // Step: select a block that has a parent.
  const measured = await selectChoiceAndMeasure();
  assert.ok(measured.firstAction.height > 0);
  // Step: measure the Walk back button, the Remove button and the Destination picker.
  // const walkBack = JSON.parse(await executeExpression(`JSON.stringify((() => {
  const walkBack: { walkBackTop: number; removeTop: number; isInActionsRow: boolean; isInDestinationRow: boolean; title: string } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
    const walkBackBtn = document.getElementById('walkBackBtn');
    // A choice has the "Remove choice" button in the place of the Remove button.
    // const removeBtn = document.querySelector('#nodeInspectorActions button[data-action="remove"]');
    const removeBtn = document.querySelector('#nodeInspectorActions button[data-action="remove-choice"]');
    return {
      walkBackTop: walkBackBtn.getBoundingClientRect().top, removeTop: removeBtn.getBoundingClientRect().top,
      isInActionsRow: walkBackBtn.parentElement.id === 'nodeInspectorButtonsRow' && removeBtn.closest('#nodeInspectorButtonsRow') !== null, isInDestinationRow: !!walkBackBtn.closest('#nodeInspectorControls'),
      title: walkBackBtn.title,
    };
  })())`));
  // Step: Walk back is in the buttons row, on the same line as Remove, and has a tooltip.
  assert.equal(walkBack.isInActionsRow, true);
  assert.equal(walkBack.isInDestinationRow, false);
  assert.ok(Math.abs(walkBack.walkBackTop - walkBack.removeTop) <= 2, `walk back top ${walkBack.walkBackTop}px, remove top ${walkBack.removeTop}px`);
  assert.ok(walkBack.title.length > 20, `title: "${walkBack.title}"`);
});
*/
