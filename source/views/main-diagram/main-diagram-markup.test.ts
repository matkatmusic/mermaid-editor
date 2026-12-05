import { test } from "node:test";
import assert from "node:assert/strict";
import { getMainDiagramStyle, insertMainDiagram } from "./main-diagram-markup.ts";

// const MAIN_DIAGRAM_IDS = "multiSelectBadge output diagram error".split(" ");
// const MAIN_DIAGRAM_IDS = "multiSelectBadge notInDiagramPopup output diagram error".split(" ");
// const MAIN_DIAGRAM_IDS = "multiSelectBadge notInDiagramPopup output diagram error minimap minimapDrawing minimapShapes minimapView".split(" ");
function getMainDiagramIds(): string[] {
    return "multiSelectBadge notInDiagramPopup openFileMessage output diagram error minimap minimapDrawing minimapShapes minimapView".split(" ");
}

function createDocumentStandIn(appendedElements: unknown[]): Document {
    return {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
}

function insertMainDiagramWithStandIns(appendedElements: unknown[], insertions: { position: string; markup: string }[]): void {
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
    const previousDocument = globalThis.document;
    globalThis.document = createDocumentStandIn(appendedElements);
    insertMainDiagram(parent);
    globalThis.document = previousDocument;
}

function test_insertMainDiagram_adds_its_style_and_its_elements(): void {
    // Scenario: insertMainDiagram adds its style to document.head and its markup to the parent.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    // Step: run the function, then put the previous document back.
    insertMainDiagramWithStandIns(appendedElements, insertions);
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getMainDiagramStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getMainDiagramIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertMainDiagram_adds_its_style_and_its_elements", test_insertMainDiagram_adds_its_style_and_its_elements);
