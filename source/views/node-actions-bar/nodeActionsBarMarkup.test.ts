import { test } from "node:test";
import assert from "node:assert/strict";
import { getNodeActionsBarStyle, insertNodeActionsBar } from "./nodeActionsBarMarkup.ts";

function getNodeActionsBarIds(): string[] {
    return "nodeActions selectedNode addQuestionAfterBtn addBlockAfterBtn removeQuestionBtn removeBlockBtn addChoiceBtn removeChoiceBtn".split(" ");
}

function createRecordingParent(insertions: { position: string; markup: string }[]): Element {
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) };
    return parent as unknown as Element;
}

function createRecordingDocument(appendedElements: unknown[]): Document {
    const recordingDocument = {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    };
    return recordingDocument as unknown as Document;
}

function assertInsertNodeActionsBarAddsItsStyleAndItsElements(): void {
    // Scenario: insertNodeActionsBar puts its own style and markup on the page.
    // Step: stand-ins record what the function adds to document.head and to the parent.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = createRecordingParent(insertions);
    const previousDocument = globalThis.document;
    globalThis.document = createRecordingDocument(appendedElements);
    // Step: run the function, then put the previous document back.
    insertNodeActionsBar(parent);
    globalThis.document = previousDocument;
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getNodeActionsBarStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getNodeActionsBarIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertNodeActionsBar_adds_its_style_and_its_elements", assertInsertNodeActionsBarAddsItsStyleAndItsElements);
