import { test } from "node:test";
import assert from "node:assert/strict";
import { getInspectorNoticeStyle, insertInspectorNotice } from "./inspector-notice-markup.ts";

function getInspectorNoticeIds(): string[] {
    return "inspectorNotice".split(" ");
}

function execute_insertInspectorNoticeWithFakeDocument(): { appendedElements: unknown[]; insertions: { position: string; markup: string }[] } {
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
    const previousDocument = globalThis.document;
    globalThis.document = {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
    insertInspectorNotice(parent);
    globalThis.document = previousDocument;
    return { appendedElements, insertions };
}

function test_insertInspectorNotice_adds_its_style_and_its_elements(): void {
    // Scenario: insertInspectorNotice adds its own style and markup. Stand-ins record the calls.
    const { appendedElements, insertions } = execute_insertInspectorNoticeWithFakeDocument();
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getInspectorNoticeStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getInspectorNoticeIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertInspectorNotice_adds_its_style_and_its_elements", test_insertInspectorNotice_adds_its_style_and_its_elements);
