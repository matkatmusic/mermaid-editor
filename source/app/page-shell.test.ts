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

function containsSharedStyleChild(fakeHead: FakeElement): boolean {
    for (const child of fakeHead.appendedChildren) {
        const holdsSharedStyle = child.textContent.includes("--tok-keyword");
        if (holdsSharedStyle) {
            return true;
        }
    }
    return false;
}

interface FakePage {
    fakeHead: FakeElement;
    fakeBody: FakeElement;
    fakeMain: FakeElement;
    fakeWorkspace: FakeElement;
    fakeCenterColumn: FakeElement;
}

function createFakePage(): FakePage {
    return {
        fakeHead: createFakeElement(),
        fakeBody: createFakeElement(),
        fakeMain: createFakeElement(),
        fakeWorkspace: createFakeElement(),
        fakeCenterColumn: createFakeElement(),
    };
}

function installFakeDocument(fakePage: FakePage): void {
    const fakeElementsBySelector: Record<string, FakeElement> = {
        "#main": fakePage.fakeMain,
        "#workspace": fakePage.fakeWorkspace,
        "#centerColumn": fakePage.fakeCenterColumn,
    };
    globalThis.document = {
        head: fakePage.fakeHead,
        body: fakePage.fakeBody,
        createElement: createFakeElement,
        querySelector: (selector: string) => fakeElementsBySelector[selector],
    } as unknown as Document;
}

function assertPageShellMarkup(fakePage: FakePage): void {
    // Step: a style added to the head holds the shared style.
    assert.equal(containsSharedStyleChild(fakePage.fakeHead), true);
    // Step: the body holds the main box, and the main box holds the workspace.
    assert.ok(fakePage.fakeBody.insertedHtml.includes('<div id="main"><div id="workspace"></div></div>'));
    // Step: the workspace holds the center column.
    assert.ok(fakePage.fakeWorkspace.insertedHtml.includes('<div id="centerColumn"></div>'));
    // Step: the center column and the main box each receive markup from their views.
    assert.ok(fakePage.fakeCenterColumn.insertedHtml.length >= 2);
    assert.ok(fakePage.fakeMain.insertedHtml.length >= 1);
}

function assertInsertPageShellAddsStyleAndNestsBoxes(): void {
    // Scenario: insertPageShell adds the shared style and builds three nested boxes.
    // Step: swap in a fake page that records the html put into each element.
    const previousDocument = globalThis.document;
    const fakePage = createFakePage();
    installFakeDocument(fakePage);
    try {
        // Step: run the function.
        insertPageShell();
        assertPageShellMarkup(fakePage);
    }
    finally {
        globalThis.document = previousDocument;
    }
}

test("test_insertPageShell_adds_shared_style_and_nests_main_workspace_and_center_column", assertInsertPageShellAddsStyleAndNestsBoxes);
