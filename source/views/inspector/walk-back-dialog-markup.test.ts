import { test } from "node:test";
import assert from "node:assert/strict";
import { getWalkBackDialogStyle, insertWalkBackDialog } from "./walk-back-dialog-markup.ts";

function getWalkBackDialogIds(): string[] {
    return "walkBackDialog walkBackChoices walkBackCancelBtn".split(" ");
}

function createFakeParent(insertions: { position: string; markup: string }[]): Element {
    function insertAdjacentHTML(position: string, markup: string) {
        return insertions.push({ position, markup });
    }
    return { insertAdjacentHTML } as unknown as Element;
}

function createFakeDocument(appendedElements: unknown[]): Document {
    function createElement(tagName: string) {
        return { tagName, textContent: "" };
    }
    function append(element: unknown) {
        return appendedElements.push(element);
    }
    return { createElement, head: { append } } as unknown as Document;
}

function test_insertWalkBackDialog_adds_its_style_and_its_elements() {
    // Scenario: insertWalkBackDialog adds its style and markup. Stand-ins record what it adds.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = createFakeParent(insertions);
    const previousDocument = globalThis.document;
    globalThis.document = createFakeDocument(appendedElements);
    // Step: run the function, then put the previous document back.
    insertWalkBackDialog(parent);
    globalThis.document = previousDocument;
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getWalkBackDialogStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getWalkBackDialogIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertWalkBackDialog_adds_its_style_and_its_elements", test_insertWalkBackDialog_adds_its_style_and_its_elements);
