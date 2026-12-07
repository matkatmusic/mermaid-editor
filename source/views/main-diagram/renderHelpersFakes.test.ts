import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { addFakeDiagramElement, createFakeDomModule, createFakeElement, createFakeErrorLineLinksModule, loadRenderHelpersWithFakeDom, resetSelectionState } from "./renderHelpersFakes.ts";

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../editor-drawer/errorLineLinks.ts", createFakeErrorLineLinksModule);
}

async function loadEmptyHarness() {
    const { harness } = await loadRenderHelpersWithFakeDom();
    harness.diagramElements.length = 0;
    return harness;
}

async function assertQuerySelectorAllFindsElementsWithTheClass() {
    // Scenario: a class selector finds only the elements that have that class.  Step: two elements are in the diagram, and only one has the class.
    const harness = await loadEmptyHarness();
    const marked = addFakeDiagramElement(harness, "A", ["editor-selected"]);
    addFakeDiagramElement(harness, "B");
    // Step: ask the fake dom module for the class selector.
    const matches = createFakeDomModule().diagramBox.querySelectorAll(".editor-selected");
    // Step: only the marked element comes back.
    assert.equal(matches.length, 1);
    assert.equal(matches[0], marked);
}
test("querySelectorAll finds only the elements with the class", assertQuerySelectorAllFindsElementsWithTheClass);

async function assertQuerySelectorAllReturnsEmptyListWithoutMatch() {
    // Scenario: a class that no element has gives an empty list.  Step: one element is in the diagram, without the class.
    const harness = await loadEmptyHarness();
    addFakeDiagramElement(harness, "A");
    // Step: ask for a class that is not there.
    const matches = createFakeDomModule().diagramBox.querySelectorAll(".editor-preview");
    // Step: the list is empty.
    assert.equal(matches.length, 0);
}
test("querySelectorAll returns an empty list when no element matches", assertQuerySelectorAllReturnsEmptyListWithoutMatch);

async function assertQuerySelectorAllKeepsTheOrderOfTheElements() {
    // Scenario: the matching elements come back in the order they were added.  Step: two elements with the same class are added.
    const harness = await loadEmptyHarness();
    const first = addFakeDiagramElement(harness, "A", ["editor-preview"]);
    const second = addFakeDiagramElement(harness, "B", ["editor-preview"]);
    // Step: ask for the class.
    const matches = createFakeDomModule().diagramBox.querySelectorAll(".editor-preview");
    // Step: the first added element is first.
    assert.equal(matches.length, 2);
    assert.equal(matches[0], first);
    assert.equal(matches[1], second);
}
test("querySelectorAll keeps the order in which the elements were added", assertQuerySelectorAllKeepsTheOrderOfTheElements);

async function assertQuerySelectorAllFindsElementsWithIdPart() {
    // Scenario: an id selector with a star finds the elements whose id contains the text.  Step: two elements have different ids.
    const harness = await loadEmptyHarness();
    const node = addFakeDiagramElement(harness, "diagram-1-flowchart-A-0");
    addFakeDiagramElement(harness, "diagram-1-flowchart-B-1");
    // Step: ask for the id part of the first element.
    const matches = createFakeDomModule().diagramBox.querySelectorAll('[id*="flowchart-A-"]');
    // Step: only the first element comes back.
    assert.equal(matches.length, 1);
    assert.equal(matches[0], node);
}
test("querySelectorAll finds the elements whose id contains the text", assertQuerySelectorAllFindsElementsWithIdPart);

async function assertQuerySelectorAllFindsClusterByIdEnd() {
    // Scenario: a cluster selector finds the element that starts with cluster and ends with the id.  Step: two elements end with GROUP_ONE, and only one starts with cluster.
    const harness = await loadEmptyHarness();
    const cluster = addFakeDiagramElement(harness, "cluster-diagram-1-GROUP_ONE");
    addFakeDiagramElement(harness, "diagram-1-GROUP_ONE");
    // Step: ask for the cluster selector.
    const matches = createFakeDomModule().diagramBox.querySelectorAll('g.cluster[id$="GROUP_ONE"]');
    // Step: only the cluster element comes back.
    assert.equal(matches.length, 1);
    assert.equal(matches[0], cluster);
}
test("querySelectorAll finds a cluster by the end of its id", assertQuerySelectorAllFindsClusterByIdEnd);

async function assertQuerySelectorAllSkipsClusterWithOtherIdEnd() {
    // Scenario: a cluster whose id ends with other text is not found.  Step: one cluster ends with GROUP_TWO.
    const harness = await loadEmptyHarness();
    addFakeDiagramElement(harness, "cluster-diagram-1-GROUP_TWO");
    // Step: ask for the cluster GROUP_ONE.
    const matches = createFakeDomModule().diagramBox.querySelectorAll('g.cluster[id$="GROUP_ONE"]');
    // Step: nothing comes back.
    assert.equal(matches.length, 0);
}
test("querySelectorAll skips a cluster that ends with other text", assertQuerySelectorAllSkipsClusterWithOtherIdEnd);

async function assertQuerySelectorReturnsTheFirstMatch() {
    // Scenario: with two matching elements, querySelector returns the one added first.  Step: two elements have the same class.
    const harness = await loadEmptyHarness();
    const first = addFakeDiagramElement(harness, "A", ["editor-selected"]);
    addFakeDiagramElement(harness, "B", ["editor-selected"]);
    // Step: ask for the class.
    const match = createFakeDomModule().diagramBox.querySelector(".editor-selected");
    // Step: the first element comes back.
    assert.equal(match, first);
}
test("querySelector returns the first matching element", assertQuerySelectorReturnsTheFirstMatch);

async function assertQuerySelectorReturnsNullWithoutMatch() {
    // Scenario: with no matching element, querySelector returns null.  Step: the diagram has no elements.
    await loadEmptyHarness();
    // Step: ask for a class.
    const match = createFakeDomModule().diagramBox.querySelector(".editor-selected");
    // Step: the result is null.
    assert.equal(match, null);
}
test("querySelector returns null when no element matches", assertQuerySelectorReturnsNullWithoutMatch);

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
    // Scenario: the load function returns the app state that holds the selection fields.  Step: load the render helpers with the fake dom.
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

async function assertAddFakeDiagramElementReturnsTheNewElement() {
    // Scenario: addFakeDiagramElement returns the element with the given id and classes.  Step: add an element with an id and a class.
    const harness = await loadEmptyHarness();
    const el = addFakeDiagramElement(harness, "A", ["editor-selected"]);
    // Step: the returned element has the id and the class.
    assert.equal(el.id, "A");
    assert.equal(el.classNames.has("editor-selected"), true);
}
test("addFakeDiagramElement returns the new element", assertAddFakeDiagramElementReturnsTheNewElement);

async function assertAddFakeDiagramElementStoresTheElementInTheHarness() {
    // Scenario: addFakeDiagramElement puts the element in the harness, after the elements already there.  Step: add two elements.
    const harness = await loadEmptyHarness();
    const first = addFakeDiagramElement(harness, "A");
    const second = addFakeDiagramElement(harness, "B");
    // Step: the harness holds both, in the order of adding.
    assert.equal(harness.diagramElements.length, 2);
    assert.equal(harness.diagramElements[0], first);
    assert.equal(harness.diagramElements[1], second);
}
test("addFakeDiagramElement stores the element in the harness", assertAddFakeDiagramElementStoresTheElementInTheHarness);

async function assertResetSelectionStateEmptiesTheDiagramElements() {
    // Scenario: resetSelectionState removes all diagram elements from the harness.  Step: the harness holds one element.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    addFakeDiagramElement(harness, "A");
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: the harness holds no element.
    assert.equal(harness.diagramElements.length, 0);
}
test("resetSelectionState empties the diagram elements", assertResetSelectionStateEmptiesTheDiagramElements);

async function assertResetSelectionStateClearsTheSelectedNodeAndSubgraph() {
    // Scenario: resetSelectionState clears the selected node and the selected subgraph.  Step: a node and a subgraph are selected.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    state.selectedEditorNodeId = "A";
    state.selectedSubgraphId = "GROUP_ONE";
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: both are null.
    assert.equal(state.selectedEditorNodeId, null);
    assert.equal(state.selectedSubgraphId, null);
}
test("resetSelectionState clears the selected node and subgraph", assertResetSelectionStateClearsTheSelectedNodeAndSubgraph);

async function assertResetSelectionStateEmptiesTheMultiSelection() {
    // Scenario: resetSelectionState empties the list of multi selected nodes.  Step: two nodes are multi selected.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    state.multiSelectedNodeIds = ["A", "B"];
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: the list is empty.
    assert.deepEqual(state.multiSelectedNodeIds, []);
}
test("resetSelectionState empties the multi selection", assertResetSelectionStateEmptiesTheMultiSelection);

async function assertResetSelectionStateClearsThePendingRemoval() {
    // Scenario: resetSelectionState clears the pending removal.  Step: a removal is pending.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    state.pendingRemoval = { choices: ["A", "B"], index: 1 } as unknown as typeof state.pendingRemoval;
    // Step: reset the selection state.
    resetSelectionState(harness, state);
    // Step: no removal is pending.
    assert.equal(state.pendingRemoval, null);
}
test("resetSelectionState clears the pending removal", assertResetSelectionStateClearsThePendingRemoval);

async function assertResetSelectionStateKeepsACleanStateClean() {
    // Scenario: resetSelectionState on a state that is clean already changes nothing.  Step: reset two times in a row.
    const { harness, state } = await loadRenderHelpersWithFakeDom();
    resetSelectionState(harness, state);
    resetSelectionState(harness, state);
    // Step: the state is still clean.
    assert.equal(state.selectedEditorNodeId, null);
    assert.deepEqual(state.multiSelectedNodeIds, []);
    assert.equal(harness.diagramElements.length, 0);
}
test("resetSelectionState keeps a clean state clean", assertResetSelectionStateKeepsACleanStateClean);

if (import.meta.main) {
    main();
}
