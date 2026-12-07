import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { NodeInspectorClassFakes, findInsidePickerTarget, findNoPickerTarget, loadNodeInspectorClass, createFakeDomModule, setWindowInnerHeight } from "./nodeInspectorClassFakes.ts";

function assertGetInstanceReturnsTheSameObjectEveryTime() {
    // call getInstance twice.
    const firstInstance = NodeInspectorClassFakes.getInstance();
    const secondInstance = NodeInspectorClassFakes.getInstance();
    // both calls give the same object.
    assert.equal(firstInstance, secondInstance);
}

function assertGetInstanceStartsWithAClassDefinitionInTheCodeBox() {
    // get the instance.
    const fakes = NodeInspectorClassFakes.getInstance();
    // the code box holds the hot class and a node that uses it.
    assert.equal(fakes.fakeCodeBox.value, "classDef hot fill:#f00,stroke:#900\nclass a hot");
}

function assertFakeButtonStoresTheArgumentsOfAListenerCall() {
    // get the instance and clear the stored button calls.
    const fakes = NodeInspectorClassFakes.getInstance();
    fakes.buttonListenerCalls.length = 0;
    // add a click listener to the fake button.
    const executeNothing = () => {};
    fakes.fakeClassPickerBtn.addEventListener("click", executeNothing);
    // the call is stored with its arguments in order.
    assert.deepEqual(fakes.buttonListenerCalls, [["click", executeNothing]]);
}

function assertFakeButtonReportsTheFixedRectangle() {
    // get the instance.
    const fakes = NodeInspectorClassFakes.getInstance();
    // ask the fake button for its rectangle.
    const rectangle = fakes.fakeClassPickerBtn.getBoundingClientRect();
    // the rectangle is top 100 and bottom 130.
    assert.deepEqual(rectangle, { top: 100, bottom: 130 });
}

function assertMakeFakeDomModuleReturnsTheFakesOfTheInstance() {
    // get the instance and make the module.
    const fakes = NodeInspectorClassFakes.getInstance();
    const fakeDomModule = createFakeDomModule();
    // each module export is the matching fake of the instance.
    assert.equal(fakeDomModule.classPickerBtn, fakes.fakeClassPickerBtn);
    assert.equal(fakeDomModule.classPickerLabel, fakes.fakeClassPickerLabel);
    assert.equal(fakeDomModule.classPickerList, fakes.fakeClassPickerList);
    assert.equal(fakeDomModule.classPickerSwatch, fakes.fakeClassPickerSwatch);
    assert.equal(fakeDomModule.codeBox, fakes.fakeCodeBox);
}

function assertSetWindowInnerHeightSetsTheHeightOfTheGlobalWindow() {
    // set the window height to 600.
    setWindowInnerHeight(600);
    // the global window reports 600.
    assert.equal((globalThis as unknown as { window: { innerHeight: number } }).window.innerHeight, 600);
}

function assertSetWindowInnerHeightAcceptsZero() {
    // set the window height to the lowest value, 0.
    setWindowInnerHeight(0);
    // the global window reports 0.
    assert.equal((globalThis as unknown as { window: { innerHeight: number } }).window.innerHeight, 0);
}

function assertSetWindowInnerHeightReplacesAnEarlierHeight() {
    // set the window height two times.
    setWindowInnerHeight(300);
    setWindowInnerHeight(800);
    // the global window reports the last height.
    assert.equal((globalThis as unknown as { window: { innerHeight: number } }).window.innerHeight, 800);
}

function assertFindInsidePickerTargetReturnsAnObject() {
    // find the picker target.
    const target = findInsidePickerTarget();
    // the target is an object that is not null.
    assert.deepEqual(target, {});
}

function assertFindNoPickerTargetReturnsNull() {
    // find the picker target.
    const target = findNoPickerTarget();
    // there is no target.
    assert.equal(target, null);
}

async function assertLoadNodeInspectorClassGivesTheModuleItsRenderFunction() {
    // load the module.
    const nodeInspectorClass = await loadNodeInspectorClass();
    // the module has the renderClassPicker function.
    assert.equal(typeof nodeInspectorClass.renderClassPicker, "function");
}

async function assertLoadNodeInspectorClassSetsADocumentThatStoresListenerCalls() {
    // clear the stored document calls and load the module.
    const fakes = NodeInspectorClassFakes.getInstance();
    fakes.documentListenerCalls.length = 0;
    await loadNodeInspectorClass();
    // add a click listener to the global document.
    const executeNothing = () => {};
    (globalThis as unknown as { document: { addEventListener: (...args: unknown[]) => void } }).document.addEventListener("click", executeNothing);
    // the call is stored with its arguments in order.
    assert.deepEqual(fakes.documentListenerCalls, [["click", executeNothing]]);
}

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    test("test_getInstance_returns_the_same_object_every_time", assertGetInstanceReturnsTheSameObjectEveryTime);
    test("test_getInstance_starts_with_a_class_definition_in_the_code_box", assertGetInstanceStartsWithAClassDefinitionInTheCodeBox);
    test("test_fakeClassPickerBtn_stores_the_arguments_of_a_listener_call", assertFakeButtonStoresTheArgumentsOfAListenerCall);
    test("test_fakeClassPickerBtn_reports_the_fixed_rectangle", assertFakeButtonReportsTheFixedRectangle);
    test("test_createFakeDomModule_returns_the_fakes_of_the_instance", assertMakeFakeDomModuleReturnsTheFakesOfTheInstance);
    test("test_setWindowInnerHeight_sets_the_height_of_the_global_window", assertSetWindowInnerHeightSetsTheHeightOfTheGlobalWindow);
    test("test_setWindowInnerHeight_accepts_zero", assertSetWindowInnerHeightAcceptsZero);
    test("test_setWindowInnerHeight_replaces_an_earlier_height", assertSetWindowInnerHeightReplacesAnEarlierHeight);
    test("test_findInsidePickerTarget_returns_an_object", assertFindInsidePickerTargetReturnsAnObject);
    test("test_findNoPickerTarget_returns_null", assertFindNoPickerTargetReturnsNull);
    test("test_loadNodeInspectorClass_gives_the_module_its_render_function", assertLoadNodeInspectorClassGivesTheModuleItsRenderFunction);
    test("test_loadNodeInspectorClass_sets_a_document_that_stores_listener_calls", assertLoadNodeInspectorClassSetsADocumentThatStoresListenerCalls);
}

if (import.meta.main) {
    main();
}
