import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { addFakeDiagramElement, createFakeDomModule, createFakeErrorLineLinksModule, loadRenderHelpersWithFakeDom } from "./renderHelpersFakes.ts";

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
    // Scenario: a class selector finds only the elements that have that class.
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
    // Scenario: a class that no element has gives an empty list.
    const harness = await loadEmptyHarness();
    addFakeDiagramElement(harness, "A");
    // Step: ask for a class that is not there.
    const matches = createFakeDomModule().diagramBox.querySelectorAll(".editor-preview");
    // Step: the list is empty.
    assert.equal(matches.length, 0);
}
test("querySelectorAll returns an empty list when no element matches", assertQuerySelectorAllReturnsEmptyListWithoutMatch);

async function assertQuerySelectorAllKeepsTheOrderOfTheElements() {
    // Scenario: the matching elements come back in the order they were added.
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
    // Scenario: an id selector with a star finds the elements whose id contains the text.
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
    // Scenario: a cluster selector finds the element that starts with cluster and ends with the id.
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

async function assertAddFakeDiagramElementReturnsTheNewElement() {
    // Scenario: addFakeDiagramElement returns the element with the given id and classes.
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

if (import.meta.main) {
    main();
}
