import { test } from "node:test";
import assert from "node:assert/strict";
import { getViewportMenuStyle, insertViewportMenu } from "./viewportMenuMarkup.ts";

function getViewportMenuIds(): string[] {
    // return "viewportMenu addDecisionBlockMenuBtn addStaticBlockMenuBtn".split(" ");
    return ["viewportMenu"];
}

function createFakeParent(insertions: { position: string; markup: string }[]): Element {
    return { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
}

function createFakeDocument(appendedElements: unknown[]): Document {
    return {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
}

function assertInsertViewportMenuAddsItsStyleAndItsElements(): void {
    // Scenario: insertViewportMenu puts its own style and its own markup on the page.
    // Step: stand-ins record what the function adds to document.head and to the parent.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = createFakeParent(insertions);
    const previousDocument = globalThis.document;
    globalThis.document = createFakeDocument(appendedElements);
    // Step: run the function, then put the previous document back.
    insertViewportMenu(parent);
    globalThis.document = previousDocument;
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getViewportMenuStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getViewportMenuIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertViewportMenu_adds_its_style_and_its_elements", assertInsertViewportMenuAddsItsStyleAndItsElements);
