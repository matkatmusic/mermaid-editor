import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { NodeInspectorClassFakes, findInsidePickerTarget, findNoPickerTarget, loadNodeInspectorClass, createFakeDomModule, setWindowInnerHeight } from "./nodeInspectorClassFakes.ts";

async function assertClassPickerRowsListEachClassThenTheNoneRow() {
    // Scenario: the rows hold one row per class and a last "(none)" row.  Step: build the rows from a source with one class.
    const nodeInspectorClass = await loadNodeInspectorClass();
    const rows = nodeInspectorClass.buildClassPickerRows(NodeInspectorClassFakes.getInstance().fakeCodeBox.value);
    // Step: there are two rows.
    assert.equal(rows.length, 2);
    // Step: the first row names the class and shows its colours.
    assert.match(rows[0], /data-class-name="hot"/);
    assert.match(rows[0], /background:#f00;border-color:#900/);
    // Step: the last row is the "(none)" row.
    assert.match(rows[1], /data-class-none/);
}

async function assertRenderShowsTheClassOfTheNodeAndHidesTheList() {
    // Scenario: render the picker for node a, which has class hot.  Step: render.
    const nodeInspectorClass = await loadNodeInspectorClass();
    const fakes = NodeInspectorClassFakes.getInstance();
    nodeInspectorClass.renderClassPicker({ id: "a" });
    // Step: the button, label and swatch show class hot.
    assert.equal(fakes.fakeClassPickerBtn.dataset.nodeId, "a");
    assert.equal(fakes.fakeClassPickerLabel.textContent, "hot");
    assert.equal(fakes.fakeClassPickerSwatch.style.background, "#f00");
    assert.equal(fakes.fakeClassPickerSwatch.style.borderColor, "#900");
    // Step: the list ends with the "new..." row and is hidden.
    assert.match(fakes.fakeClassPickerList.innerHTML, /data-class-new>new\.\.\.<\/button>$/);
    assert.equal(fakes.fakeClassPickerList.hidden, true);
}

async function assertRenderShowsNoneForANodeWithoutAClass() {
    // Scenario: render the picker for node b, which has no class.  Step: render.
    const nodeInspectorClass = await loadNodeInspectorClass();
    const fakes = NodeInspectorClassFakes.getInstance();
    nodeInspectorClass.renderClassPicker({ id: "b" });
    // Step: the label says "(none)" and the swatch is clear.
    assert.equal(fakes.fakeClassPickerLabel.textContent, "(none)");
    assert.equal(fakes.fakeClassPickerSwatch.style.background, "transparent");
    assert.equal(fakes.fakeClassPickerSwatch.style.borderColor, "#999");
}

async function assertRenderAddsAButtonClickListenerAndADocumentClickListener() {
    // Scenario: a render connects the button and the document click listeners.  Step: render.
    const nodeInspectorClass = await loadNodeInspectorClass();
    const fakes = NodeInspectorClassFakes.getInstance();
    nodeInspectorClass.renderClassPicker({ id: "a" });
    // Step: both targets got a click listener.
    assert.equal(fakes.buttonListenerCalls.at(-1)![0], "click");
    assert.equal(fakes.documentListenerCalls.at(-1)![0], "click");
}

async function assertToggleOpensTheHiddenListAndAClickOutsideClosesIt() {
    // Scenario: the button click opens the list and a click outside closes it.  Step: render so the list is hidden, then take the listeners.
    const nodeInspectorClass = await loadNodeInspectorClass();
    const fakes = NodeInspectorClassFakes.getInstance();
    nodeInspectorClass.renderClassPicker({ id: "a" });
    const toggleList = fakes.buttonListenerCalls.at(-1)![1] as () => void;
    const closeOnOutsideClick = fakes.documentListenerCalls.at(-1)![1] as (event: unknown) => void;
    setWindowInnerHeight(600);
    // Step: the button click shows the list.
    toggleList();
    assert.equal(fakes.fakeClassPickerList.hidden, false);
    // Step: a click inside the picker keeps the list open.
    closeOnOutsideClick({ target: { closest: findInsidePickerTarget } });
    assert.equal(fakes.fakeClassPickerList.hidden, false);
    // Step: a click outside the picker hides the list.
    closeOnOutsideClick({ target: { closest: findNoPickerTarget } });
    assert.equal(fakes.fakeClassPickerList.hidden, true);
}

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    test("test_buildClassPickerRows_lists_each_class_then_the_none_row", assertClassPickerRowsListEachClassThenTheNoneRow);
    test("test_renderClassPicker_shows_the_class_of_the_node_and_hides_the_list", assertRenderShowsTheClassOfTheNodeAndHidesTheList);
    test("test_renderClassPicker_shows_none_for_a_node_without_a_class", assertRenderShowsNoneForANodeWithoutAClass);
    test("test_renderClassPicker_adds_a_button_click_listener_and_a_document_click_listener", assertRenderAddsAButtonClickListenerAndADocumentClickListener);
    test("test_toggleClassPickerList_opens_the_hidden_list_and_a_click_outside_closes_it", assertToggleOpensTheHiddenListAndAClickOutsideClosesIt);
}

if (import.meta.main) {
    main();
}
