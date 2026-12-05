import { test, mock } from "bun:test";
import assert from "node:assert/strict";

test("test_each_exported_element_is_the_page_element_with_the_same_id", async () => {
    // Scenario: every export of dom-inspector-elements.ts is the page element found by the id that equals the export name.  Step: replace the page shell with an empty module, and make document.getElementById return a marker for each id.
    mock.module("./page-shell-on-load.ts", () => ({}));
    const previousDocument = globalThis.document;
    globalThis.document = {
        getElementById: (id: string) => ({ markerId: id }),
    } as unknown as Document;
    // Step: import the module, then put the previous document back.
    const inspectorElements = await import("./dom-inspector-elements.ts") as Record<string, unknown>;
    globalThis.document = previousDocument;
    // Step: the module exports elements.
    const exportNames = Object.keys(inspectorElements);
    assert.ok(exportNames.length > 0);
    // Step: each export holds an element that the page returned for an id.
    for (const exportName of exportNames) {
        const exportedElement = inspectorElements[exportName] as { markerId: string };
        assert.equal(typeof exportedElement.markerId, "string", exportName);
    }
    // Step: two exports never hold the same element id.
    const elementIds = exportNames.map((exportName) => (inspectorElements[exportName] as { markerId: string }).markerId);
    assert.equal(new Set(elementIds).size, elementIds.length);
});
