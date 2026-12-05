import { test } from "bun:test";
import assert from "node:assert/strict";
import { insertPageShell } from "./page-shell.ts";

interface FakeElement {
    insertedHtml: string[];
    textContent: string;
    appendedChildren: FakeElement[];
    insertAdjacentHTML: (position: string, html: string) => void;
    append: (child: FakeElement) => void;
}

function createFakeElement(): FakeElement {
    const fakeElement: FakeElement = {
        insertedHtml: [],
        textContent: "",
        appendedChildren: [],
        insertAdjacentHTML: (_position: string, html: string) => {
            fakeElement.insertedHtml.push(html);
        },
        append: (child: FakeElement) => {
            fakeElement.appendedChildren.push(child);
        },
    };
    return fakeElement;
}

function hasSharedStyleChild(fakeHead: FakeElement): boolean {
    for (const child of fakeHead.appendedChildren) {
        const holdsSharedStyle = child.textContent.includes("--tok-keyword");
        if (holdsSharedStyle) {
            return true;
        }
    }
    return false;
}

test("test_insertPageShell_adds_shared_style_and_nests_main_workspace_and_center_column", () => {
    // Scenario: insertPageShell puts the shared style in the head and builds the main, workspace and centerColumn boxes.  Step: swap in a fake page that records the html put into each element.
    const previousDocument = globalThis.document;
    const fakeHead = createFakeElement();
    const fakeBody = createFakeElement();
    const fakeMain = createFakeElement();
    const fakeWorkspace = createFakeElement();
    const fakeCenterColumn = createFakeElement();
    const fakeElementsBySelector: Record<string, FakeElement> = {
        "#main": fakeMain,
        "#workspace": fakeWorkspace,
        "#centerColumn": fakeCenterColumn,
    };
    globalThis.document = {
        head: fakeHead,
        body: fakeBody,
        createElement: createFakeElement,
        querySelector: (selector: string) => fakeElementsBySelector[selector],
    } as unknown as Document;
    try {
        // Step: run the function.
        insertPageShell();
        // Step: a style added to the head holds the shared style.
        assert.equal(hasSharedStyleChild(fakeHead), true);
        // Step: the body holds the main box, and the main box holds the workspace.
        assert.ok(fakeBody.insertedHtml.includes('<div id="main"><div id="workspace"></div></div>'));
        // Step: the workspace holds the center column.
        assert.ok(fakeWorkspace.insertedHtml.includes('<div id="centerColumn"></div>'));
        // Step: the center column and the main box each receive markup from their views.
        assert.ok(fakeCenterColumn.insertedHtml.length >= 2);
        assert.ok(fakeMain.insertedHtml.length >= 1);
    }
    finally {
        globalThis.document = previousDocument;
    }
});
