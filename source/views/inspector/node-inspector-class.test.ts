import { test, mock } from "bun:test";
import assert from "node:assert/strict";

const buttonListenerCalls: unknown[][] = [];
const documentListenerCalls: unknown[][] = [];
const fakeClassPickerBtn = { dataset: {} as Record<string, string>, addEventListener: (...args: unknown[]) => buttonListenerCalls.push(args) };
const fakeClassPickerLabel = { textContent: "" };
const fakeClassPickerSwatch = { style: { background: "", borderColor: "" } };
const fakeClassPickerList = { innerHTML: "", hidden: false };
const fakeCodeBox = { value: "classDef hot fill:#f00,stroke:#900\nclass a hot" };
(globalThis as any).document = { addEventListener: (...args: unknown[]) => documentListenerCalls.push(args) };

mock.module("../../app/dom.ts", () => ({
    classPickerBtn: fakeClassPickerBtn,
    classPickerLabel: fakeClassPickerLabel,
    classPickerList: fakeClassPickerList,
    classPickerSwatch: fakeClassPickerSwatch,
    codeBox: fakeCodeBox,
}));

const nodeInspectorClass = await import("./node-inspector-class.ts");

test("test_buildClassPickerRows_lists_each_class_then_the_none_row", () => {
    // Scenario: the rows hold one row per class and a last "(none)" row.  Step: build the rows from a source with one class.
    const rows = nodeInspectorClass.buildClassPickerRows(fakeCodeBox.value);
    // Step: there are two rows.
    assert.equal(rows.length, 2);
    // Step: the first row names the class and shows its colours.
    assert.match(rows[0], /data-class-name="hot"/);
    assert.match(rows[0], /background:#f00;border-color:#900/);
    // Step: the last row is the "(none)" row.
    assert.match(rows[1], /data-class-none/);
});

test("test_renderClassPicker_shows_the_class_of_the_node_and_hides_the_list", () => {
    // Scenario: render the picker for node a, which has class hot.  Step: render.
    nodeInspectorClass.renderClassPicker({ id: "a" });
    // Step: the button, label and swatch show class hot.
    assert.equal(fakeClassPickerBtn.dataset.nodeId, "a");
    assert.equal(fakeClassPickerLabel.textContent, "hot");
    assert.equal(fakeClassPickerSwatch.style.background, "#f00");
    assert.equal(fakeClassPickerSwatch.style.borderColor, "#900");
    // Step: the list ends with the "new..." row and is hidden.
    assert.match(fakeClassPickerList.innerHTML, /data-class-new>new\.\.\.<\/button>$/);
    assert.equal(fakeClassPickerList.hidden, true);
});

test("test_renderClassPicker_shows_none_for_a_node_without_a_class", () => {
    // Scenario: render the picker for node b, which has no class.  Step: render.
    nodeInspectorClass.renderClassPicker({ id: "b" });
    // Step: the label says "(none)" and the swatch is clear.
    assert.equal(fakeClassPickerLabel.textContent, "(none)");
    assert.equal(fakeClassPickerSwatch.style.background, "transparent");
    assert.equal(fakeClassPickerSwatch.style.borderColor, "#999");
});

test("test_renderClassPicker_adds_a_button_click_listener_and_a_document_click_listener", () => {
    // Scenario: a render connects the button and the document click listeners.  Step: render.
    nodeInspectorClass.renderClassPicker({ id: "a" });
    // Step: both targets got a click listener.
    assert.equal(buttonListenerCalls.at(-1)![0], "click");
    assert.equal(documentListenerCalls.at(-1)![0], "click");
});

test("test_toggleClassPickerList_opens_the_hidden_list_and_a_click_outside_closes_it", () => {
    // Scenario: the button click opens the list and a click outside closes it.  Step: render so the list is hidden, then take the listeners.
    nodeInspectorClass.renderClassPicker({ id: "a" });
    const toggleList = buttonListenerCalls.at(-1)![1] as () => void;
    const closeOnOutsideClick = documentListenerCalls.at(-1)![1] as (event: unknown) => void;
    (fakeClassPickerList as any).scrollHeight = 10;
    (fakeClassPickerList as any).style = {};
    (fakeClassPickerBtn as any).getBoundingClientRect = () => ({ top: 100, bottom: 130 });
    (globalThis as any).window = { innerHeight: 600 };
    // Step: the button click shows the list.
    toggleList();
    assert.equal(fakeClassPickerList.hidden, false);
    // Step: a click inside the picker keeps the list open.
    closeOnOutsideClick({ target: { closest: () => ({}) } });
    assert.equal(fakeClassPickerList.hidden, false);
    // Step: a click outside the picker hides the list.
    closeOnOutsideClick({ target: { closest: () => null } });
    assert.equal(fakeClassPickerList.hidden, true);
});

test("test_setClassPickerListPositionInsideWindow_opens_upward_when_the_list_fits_above", () => {
    // Scenario: there is more room above the button than below.  Step: set a window of 600 high and a button at top 300, bottom 330.
    (globalThis as any).window = { innerHeight: 600 };
    const button = { getBoundingClientRect: () => ({ top: 300, bottom: 330 }) } as unknown as HTMLElement;
    const list = { scrollHeight: 50, style: {} as Record<string, string> } as unknown as HTMLElement;
    // Step: place the list.
    nodeInspectorClass.setClassPickerListPositionInsideWindow(button, list);
    // Step: the list opens upward with the room above as its height.
    assert.equal(list.style.top, "auto");
    assert.equal(list.style.bottom, "100%");
    assert.equal(list.style.maxHeight, "292px");
});

test("test_setClassPickerListPositionInsideWindow_opens_downward_when_there_is_more_room_below", () => {
    // Scenario: the button is near the top and the list is too tall to fit above.  Step: set a window of 600 high and a button at top 20, bottom 50.
    (globalThis as any).window = { innerHeight: 600 };
    const button = { getBoundingClientRect: () => ({ top: 20, bottom: 50 }) } as unknown as HTMLElement;
    const list = { scrollHeight: 400, style: {} as Record<string, string> } as unknown as HTMLElement;
    // Step: place the list.
    nodeInspectorClass.setClassPickerListPositionInsideWindow(button, list);
    // Step: the list opens downward with the room below as its height.
    assert.equal(list.style.top, "100%");
    assert.equal(list.style.bottom, "auto");
    assert.equal(list.style.maxHeight, "542px");
});
