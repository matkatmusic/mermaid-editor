import { expect, mock, test } from "bun:test";

class FakeHTMLElement {
    blurCallCount = 0;
    blur() {
        this.blurCallCount += 1;
    }
}

async function loadFocusModuleWithFakeDom(activeElement: unknown, insideInspector: boolean) {
    const calls: string[] = [];
    const fakeNodeTextInput = { focus: () => calls.push("text.focus"), select: () => calls.push("text.select") };
    const fakeDestinationInput = { focus: () => calls.push("destination.focus") };
    const fakeNodeInspector = { contains: () => insideInspector };
    mock.module("../../app/dom.ts", () => ({ destinationInput: fakeDestinationInput, nodeInspector: fakeNodeInspector, nodeTextInput: fakeNodeTextInput, outputBox: {} }));
    (globalThis as any).HTMLElement = FakeHTMLElement;
    (globalThis as any).document = { activeElement };
    return { ...(await import("./node-inspector-focus.ts")), calls };
}

async function assertTextFocusFocusesThenSelectsTheTextInput() {
    // Scenario: setInspectorTextFocus focuses the text input and then selects its text.  load the module with stand-in inputs.
    const { setInspectorTextFocus, calls } = await loadFocusModuleWithFakeDom(null, false);
    // set the text focus.
    setInspectorTextFocus();
    // the text input is focused first, then selected.
    expect(calls).toEqual(["text.focus", "text.select"]);
}

async function assertDestinationFocusFocusesTheDestinationInput() {
    // Scenario: setInspectorDestinationFocus focuses the destination input.  load the module with stand-in inputs.
    const { setInspectorDestinationFocus, calls } = await loadFocusModuleWithFakeDom(null, false);
    // set the destination focus.
    setInspectorDestinationFocus();
    // only the destination input is focused.
    expect(calls).toEqual(["destination.focus"]);
}

async function assertClearFocusBlursAnElementInsideTheInspector() {
    // Scenario: clearInspectorFocus blurs the active element when it is inside the inspector.  load the module with an active element inside the inspector.
    const activeElement = new FakeHTMLElement();
    const { clearInspectorFocus } = await loadFocusModuleWithFakeDom(activeElement, true);
    // clear the focus.
    clearInspectorFocus();
    // the active element is blurred once.
    expect(activeElement.blurCallCount).toBe(1);
}

async function assertClearFocusKeepsAnElementOutsideTheInspector() {
    // Scenario: clearInspectorFocus leaves the active element alone when it is outside the inspector.  load the module with an active element outside the inspector.
    const activeElement = new FakeHTMLElement();
    const { clearInspectorFocus } = await loadFocusModuleWithFakeDom(activeElement, false);
    // clear the focus.
    clearInspectorFocus();
    // the active element is not blurred.
    expect(activeElement.blurCallCount).toBe(0);
}

test("test_setInspectorTextFocus_focuses_then_selects_the_text_input", assertTextFocusFocusesThenSelectsTheTextInput);
test("test_setInspectorDestinationFocus_focuses_the_destination_input", assertDestinationFocusFocusesTheDestinationInput);
test("test_clearInspectorFocus_blurs_an_active_element_inside_the_inspector", assertClearFocusBlursAnElementInsideTheInspector);
test("test_clearInspectorFocus_keeps_an_active_element_outside_the_inspector", assertClearFocusKeepsAnElementOutsideTheInspector);
