import { test } from "node:test";
import assert from "node:assert/strict";
import { getEditorDrawerStyle, insertEditorDrawer } from "./editorDrawerMarkup.ts";

function getEditorDrawerIds(): string[] {
    // const EDITOR_DRAWER_IDS = "drawer editor codeRow sourceGutter code errorLog drawerToggle".split(" ");
    return "drawer editor codeRow code errorLog drawerToggle".split(" ");
}

function insertEditorDrawerWithFakeDocument(parent: Element, appendedElements: unknown[]): void {
    const previousDocument = globalThis.document;
    globalThis.document = {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
    insertEditorDrawer(parent);
    globalThis.document = previousDocument;
}

function assertInsertEditorDrawerAddsItsStyleAndItsElements(): void {
    // Scenario: insertEditorDrawer puts its own style and its own markup on the page.
    // Step: stand-ins record what the function adds to document.head and to the parent.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
    // Step: run the function, then put the previous document back.
    insertEditorDrawerWithFakeDocument(parent, appendedElements);
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getEditorDrawerStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getEditorDrawerIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertEditorDrawer_adds_its_style_and_its_elements", assertInsertEditorDrawerAddsItsStyleAndItsElements);
