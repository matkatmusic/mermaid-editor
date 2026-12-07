/* eslint-disable check-file/filename-naming-convention -- the filename matches the phone-markup.ts it tests */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getPhoneStyle, insertPhone } from "./phone-markup.ts";

interface PhoneInsertionRecord {
    appendedElements: unknown[];
    insertions: { position: string; markup: string }[];
}

function getPhoneIds(): string[] {
    return "phoneWorkspace phoneOutput phoneDiagramWrap phoneDiagram".split(" ");
}

function insertPhoneAndRecord(): PhoneInsertionRecord {
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
    const previousDocument = globalThis.document;
    globalThis.document = {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
    insertPhone(parent);
    globalThis.document = previousDocument;
    return { appendedElements, insertions };
}

function assertInsertPhoneAddsItsStyleAndItsElements(): void {
    // Scenario: insertPhone adds its style and markup, which stand-ins record.
    const record = insertPhoneAndRecord();
    // Step: one style element holds the style text.
    assert.deepEqual(record.appendedElements, [{ tagName: "style", textContent: getPhoneStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(record.insertions.length, 1);
    assert.equal(record.insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getPhoneIds())
        assert.ok(record.insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertPhone_adds_its_style_and_its_elements", assertInsertPhoneAddsItsStyleAndItsElements);
