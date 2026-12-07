import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { loadNodeInspectorClass, createFakeDomModule, setWindowInnerHeight } from "./nodeInspectorClassFakes.ts";

async function assertPositionOpensUpwardWhenTheListFitsAbove() {
    // Scenario: there is more room above the button than below.  Step: set a window of 600 high and a button at top 300, bottom 330.
    const nodeInspectorClass = await loadNodeInspectorClass();
    setWindowInnerHeight(600);
    const button = { getBoundingClientRect: () => ({ top: 300, bottom: 330 }) } as unknown as HTMLElement;
    const list = { scrollHeight: 50, style: {} as Record<string, string> } as unknown as HTMLElement;
    // Step: place the list.
    nodeInspectorClass.setClassPickerListPositionInsideWindow(button, list);
    // Step: the list opens upward with the room above as its height.
    assert.equal(list.style.top, "auto");
    assert.equal(list.style.bottom, "100%");
    assert.equal(list.style.maxHeight, "292px");
}

async function assertPositionOpensDownwardWhenThereIsMoreRoomBelow() {
    // Scenario: the button is near the top and the list is too tall to fit above.  Step: set a window of 600 high and a button at top 20, bottom 50.
    const nodeInspectorClass = await loadNodeInspectorClass();
    setWindowInnerHeight(600);
    const button = { getBoundingClientRect: () => ({ top: 20, bottom: 50 }) } as unknown as HTMLElement;
    const list = { scrollHeight: 400, style: {} as Record<string, string> } as unknown as HTMLElement;
    // Step: place the list.
    nodeInspectorClass.setClassPickerListPositionInsideWindow(button, list);
    // Step: the list opens downward with the room below as its height.
    assert.equal(list.style.top, "100%");
    assert.equal(list.style.bottom, "auto");
    assert.equal(list.style.maxHeight, "542px");
}

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    test("test_setClassPickerListPositionInsideWindow_opens_upward_when_the_list_fits_above", assertPositionOpensUpwardWhenTheListFitsAbove);
    test("test_setClassPickerListPositionInsideWindow_opens_downward_when_there_is_more_room_below", assertPositionOpensDownwardWhenThereIsMoreRoomBelow);
}

if (import.meta.main) {
    main();
}
