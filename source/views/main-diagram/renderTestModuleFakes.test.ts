import { test } from "bun:test";
import assert from "node:assert/strict";
import { RenderTestFakes } from "./renderTestFakes.ts";
import { getFakeEditorGraph, getFakeModuleEntries } from "./renderTestModuleFakes.ts";

function assertFakeModuleListNamesEachModuleOneTime(): void {
    // Scenario: the list has 28 entries and no module path appears twice.  Step: read the list.
    const modulePaths: string[] = [];
    for (const [modulePath] of getFakeModuleEntries())
        modulePaths.push(modulePath);
    // Step: count the paths and the different paths.
    assert.equal(modulePaths.length, 28);
    assert.equal(new Set(modulePaths).size, 28);
}

function assertFakeDomModuleHoldsTheFakeElements(): void {
    // Scenario: the dom entry gives the fake page elements.  Step: find the dom entry.
    const domEntries = [];
    for (const moduleEntry of getFakeModuleEntries()) {
        const isDomEntry = moduleEntry[0] === "../../app/dom.ts";
        if (isDomEntry)
            domEntries.push(moduleEntry);
    }
    assert.equal(domEntries.length, 1);
    // Step: the module made by the entry is the fake elements object.
    assert.equal(domEntries[0][1](), RenderTestFakes.getInstance().fakeElements);
}

function assertFakeEditorGraphThrowsTheSetErrorAndOtherwiseGivesOneNode(): void {
    // Scenario: the fake editor graph throws when a test sets an error.
    assert.equal(getFakeEditorGraph().nodes.size, 1);
    // Step: set an error and read the graph.
    const graphError = new Error("bad diagram");
    RenderTestFakes.getInstance().fakeGraphBehavior.error = graphError;
    // Step: the read throws that error.
    assert.throws(getFakeEditorGraph, graphError);
    RenderTestFakes.getInstance().fakeGraphBehavior.error = null;
}

test("test_the_fake_module_list_names_each_module_one_time", assertFakeModuleListNamesEachModuleOneTime);
test("test_the_fake_dom_module_holds_the_fake_elements", assertFakeDomModuleHoldsTheFakeElements);
test("test_getFakeEditorGraph_throws_the_set_error_and_otherwise_gives_one_node", assertFakeEditorGraphThrowsTheSetErrorAndOtherwiseGivesOneNode);
