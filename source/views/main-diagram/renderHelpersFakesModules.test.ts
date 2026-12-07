import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { createFakeDomModule, createFakeElement, createFakeErrorLineLinksModule, loadRenderHelpersWithFakeDom } from "./renderHelpersFakes.ts";

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../editor-drawer/errorLineLinks.ts", createFakeErrorLineLinksModule);
}

async function assertDomModuleSharesTheBadgeWithTheHarness() {
    // Scenario: the badge in the fake dom module is the badge that the harness holds.  Step: load the harness.
    const { harness } = await loadRenderHelpersWithFakeDom();
    // Step: create the fake dom module.
    const domModule = createFakeDomModule();
    // Step: both point to the same badge object.
    assert.equal(domModule.multiSelectBadge, harness.multiSelectBadge);
}
test("the fake dom module shares its badge with the harness", assertDomModuleSharesTheBadgeWithTheHarness);

function assertDomModuleStartsWithEmptyCodeBox() {
    // Scenario: the code box of the fake dom module starts empty.  Step: create the fake dom module.
    const domModule = createFakeDomModule();
    // Step: the code box value is an empty text.
    assert.equal(domModule.codeBox.value, "");
}
test("the fake dom module has an empty code box", assertDomModuleStartsWithEmptyCodeBox);

function assertErrorLineLinksModuleRendersNothing() {
    // Scenario: the fake error line links module has a render function that does nothing.  Step: create the fake module.
    const errorLineLinksModule = createFakeErrorLineLinksModule();
    // Step: call the render function.
    const renderResult = errorLineLinksModule.renderErrorMessageWithLineLinks();
    // Step: the render function returns nothing.
    assert.equal(renderResult, undefined);
}
test("the fake error line links module renders nothing", assertErrorLineLinksModuleRendersNothing);

async function assertLoadReturnsTheRenderHelpersModule() {
    // Scenario: the load function returns the render helpers module.  Step: load the render helpers with the fake dom.
    const { renderHelpers } = await loadRenderHelpersWithFakeDom();
    // Step: the module has the renderEditorSelection function.
    assert.equal(typeof renderHelpers.renderEditorSelection, "function");
}
test("loadRenderHelpersWithFakeDom returns the render helpers module", assertLoadReturnsTheRenderHelpersModule);

async function assertLoadReturnsTheSameHarnessEachTime() {
    // Scenario: two loads give the same harness object.  Step: load two times.
    const firstLoad = await loadRenderHelpersWithFakeDom();
    const secondLoad = await loadRenderHelpersWithFakeDom();
    // Step: both loads hold the same harness.
    assert.equal(firstLoad.harness, secondLoad.harness);
}
test("loadRenderHelpersWithFakeDom returns the same harness each time", assertLoadReturnsTheSameHarnessEachTime);

async function assertLoadReturnsTheAppState() {
    // Scenario: the load function returns the app state with the selection fields.
    const { state } = await loadRenderHelpersWithFakeDom();
    // Step: the state has the list of multi selected node ids.
    assert.equal(Array.isArray(state.multiSelectedNodeIds), true);
}
test("loadRenderHelpersWithFakeDom returns the app state", assertLoadReturnsTheAppState);

function assertCreateFakeElementKeepsTheId() {
    // Scenario: a new fake element keeps the id that was given.  Step: create an element with an id.
    const el = createFakeElement("diagram-1-flowchart-A-0");
    // Step: the id is the same.
    assert.equal(el.id, "diagram-1-flowchart-A-0");
}
test("createFakeElement keeps the given id", assertCreateFakeElementKeepsTheId);

function assertCreateFakeElementStartsWithoutClassesByDefault() {
    // Scenario: a fake element made without class names has no classes.  Step: create an element with no class names.
    const el = createFakeElement("A");
    // Step: the class set is empty.
    assert.equal(el.classNames.size, 0);
}
test("createFakeElement starts without classes when none are given", assertCreateFakeElementStartsWithoutClassesByDefault);

function assertCreateFakeElementKeepsTheGivenClasses() {
    // Scenario: a fake element has the class names that were given.  Step: create an element with two class names.
    const el = createFakeElement("A", ["editor-selected", "editor-preview"]);
    // Step: both class names are in the set.
    assert.equal(el.classNames.has("editor-selected"), true);
    assert.equal(el.classNames.has("editor-preview"), true);
}
test("createFakeElement keeps the given class names", assertCreateFakeElementKeepsTheGivenClasses);

function assertClassListAddAddsTheClass() {
    // Scenario: classList.add puts a class on the element.  Step: create an element without classes.
    const el = createFakeElement("A");
    // Step: add a class two times.
    el.classList.add("editor-selected");
    el.classList.add("editor-selected");
    // Step: the class is on the element one time.
    assert.equal(el.classNames.has("editor-selected"), true);
    assert.equal(el.classNames.size, 1);
}
test("classList.add of a fake element puts the class on the element once", assertClassListAddAddsTheClass);

function assertClassListRemoveRemovesTheClass() {
    // Scenario: classList.remove takes a class off the element.  Step: create an element with a class.
    const el = createFakeElement("A", ["editor-selected"]);
    // Step: remove the class.
    el.classList.remove("editor-selected");
    // Step: the class is gone.
    assert.equal(el.classNames.has("editor-selected"), false);
}
test("classList.remove of a fake element takes the class off", assertClassListRemoveRemovesTheClass);

function assertClassListRemoveKeepsOtherClasses() {
    // Scenario: classList.remove of a class that is not there changes nothing.  Step: create an element with one class.
    const el = createFakeElement("A", ["editor-selected"]);
    // Step: remove a class that the element does not have.
    el.classList.remove("editor-preview");
    // Step: the first class is still there.
    assert.equal(el.classNames.has("editor-selected"), true);
}
test("classList.remove of a missing class keeps the other classes", assertClassListRemoveKeepsOtherClasses);

if (import.meta.main) {
    main();
}
