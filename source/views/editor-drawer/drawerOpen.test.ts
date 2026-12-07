import { expect, mock, test } from "bun:test";

async function loadDrawerOpenWithFakeDom() {
    const toggleCalls: [string, boolean][] = [];
    const fakeDrawer = { classList: { toggle: (className: string, force: boolean) => toggleCalls.push([className, force]) } };
    let inspectorPositionUpdateCount = 0;
    function createFakeDomModule() {
        return { drawer: fakeDrawer };
    }
    function countInspectorPositionUpdate() {
        inspectorPositionUpdateCount += 1;
    }
    function createFakeNodeInspectorFocusModule() {
        return { updateNodeInspectorPosition: countInspectorPositionUpdate };
    }
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../inspector/nodeInspectorFocus.ts", createFakeNodeInspectorFocusModule);
    const { setDrawerOpen } = await import("./drawerOpen.ts");
    return { setDrawerOpen, toggleCalls, getInspectorPositionUpdateCount: () => inspectorPositionUpdateCount };
}

async function assertOpeningRemovesClosedClassAndUpdatesInspector() {
    // Scenario: opening the drawer removes the "closed" class and moves the inspector.  load the module with a stand-in drawer.
    const { setDrawerOpen, toggleCalls, getInspectorPositionUpdateCount } = await loadDrawerOpenWithFakeDom();
    // open the drawer.
    setDrawerOpen(true);
    // the "closed" class is forced off.
    expect(toggleCalls).toEqual([["closed", false]]);
    // the inspector position updates once.
    expect(getInspectorPositionUpdateCount()).toBe(1);
}

async function assertClosingAddsClosedClassAndUpdatesInspector() {
    // Scenario: closing the drawer adds the "closed" class and moves the inspector.  load the module with a stand-in drawer.
    const { setDrawerOpen, toggleCalls, getInspectorPositionUpdateCount } = await loadDrawerOpenWithFakeDom();
    // close the drawer.
    setDrawerOpen(false);
    // the "closed" class is forced on.
    expect(toggleCalls).toEqual([["closed", true]]);
    // the inspector position updates once.
    expect(getInspectorPositionUpdateCount()).toBe(1);
}

test("test_setDrawerOpen_true_removes_the_closed_class_and_updates_the_inspector", assertOpeningRemovesClosedClassAndUpdatesInspector);
test("test_setDrawerOpen_false_adds_the_closed_class_and_updates_the_inspector", assertClosingAddsClosedClassAndUpdatesInspector);
