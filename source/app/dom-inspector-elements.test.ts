import { test, mock } from "bun:test";
import assert from "node:assert/strict";

function createEmptyModule(): Record<string, never> {
    return {};
}

async function loadInspectorElementsWithMarkerDocument(): Promise<Record<string, unknown>> {
    // Step: replace the page shell with an empty module.
    mock.module("./page-shell-on-load.ts", createEmptyModule);
    // Step: make document.getElementById return a marker for each id.
    const previousDocument = globalThis.document;
    globalThis.document = {
        getElementById: (id: string) => ({ markerId: id }),
    } as unknown as Document;
    // Step: import the module, then put the previous document back.
    const inspectorElements = await import("./dom-inspector-elements.ts") as Record<string, unknown>;
    globalThis.document = previousDocument;
    return inspectorElements;
}

async function assertEachExportedElementIsPageElementWithSameId(): Promise<void> {
    // Scenario: every export of dom-inspector-elements.ts is a page element found by an id.
    const inspectorElements = await loadInspectorElementsWithMarkerDocument();
    // Step: the module exports elements.
    const exportNames = Object.keys(inspectorElements);
    assert.ok(exportNames.length > 0);
    // Step: each export holds an element that the page returned for an id.
    const elementIds: string[] = [];
    for (const exportName of exportNames) {
        const exportedElement = inspectorElements[exportName] as { markerId: string };
        assert.equal(typeof exportedElement.markerId, "string", exportName);
        elementIds.push(exportedElement.markerId);
    }
    // Step: two exports never hold the same element id.
    assert.equal(new Set(elementIds).size, elementIds.length);
}

test("test_each_exported_element_is_the_page_element_with_the_same_id", assertEachExportedElementIsPageElementWithSameId);
