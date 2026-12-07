import { test } from "node:test";
import assert from "node:assert/strict";
import { insertClassEditorDialog } from "./classEditorDialogMarkup.ts";

function getClassEditorDialogIds(): string[] {
    return "classEditorDialog classEditorName classEditorFill classEditorStroke classEditorError classEditorCancelBtn classEditorCreateBtn".split(" ");
}

function createRecordingParent(insertions: { position: string; markup: string }[]): Element {
    function insertAdjacentHTML(position: string, markup: string): void {
        insertions.push({ position, markup });
    }
    return { insertAdjacentHTML } as unknown as Element;
}

function createRecordingDocument(appendedElements: unknown[]): Document {
    function createElement(tagName: string): object {
        return { tagName, textContent: "" };
    }
    function append(element: unknown): void {
        appendedElements.push(element);
    }
    return { createElement, head: { append } } as unknown as Document;
}

function test_insertClassEditorDialog_addsItsElementsAndNoStyle(): void {
    // Scenario: insertClassEditorDialog puts its own markup on the page.
    // The dialog has no style of its own.
    // Step: stand-ins record what the function adds to document.head and to the parent.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = createRecordingParent(insertions);
    const previousDocument = globalThis.document;
    globalThis.document = createRecordingDocument(appendedElements);
    // Step: run the function, then put the previous document back.
    insertClassEditorDialog(parent);
    globalThis.document = previousDocument;
    // Step: no style element goes on the page.
    assert.deepEqual(appendedElements, []);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getClassEditorDialogIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertClassEditorDialog_adds_its_elements_and_no_style", test_insertClassEditorDialog_addsItsElementsAndNoStyle);
