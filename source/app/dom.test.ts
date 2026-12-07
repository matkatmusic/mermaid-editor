import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface LoadedDom {
    domModule: typeof import("./dom.ts");
    fakeBody: object;
    resetDocument: () => void;
}

function createEmptyModule(): object {
    return {};
}

function createSourceEditorModule(): object {
    return { SourceEditor: class {} };
}

function createFakeDocument(fakeBody: object): Document {
    // The module is cached after the first import, so the output box must not depend on this call's child.
    const fakeOutputBox = { contains: (node: unknown) => (node as { isOutputBoxChild?: boolean }).isOutputBoxChild === true };
    return {
        body: fakeBody,
        getElementById: (id: string) => (id === "output" ? fakeOutputBox : { markerId: id }),
    } as unknown as Document;
}

async function loadDomModule(): Promise<LoadedDom> {
    mock.module("./page-shell-on-load.ts", createEmptyModule);
    mock.module("../views/editor-drawer/source-editor.ts", createSourceEditorModule);
    const previousDocument = globalThis.document;
    const fakeBody = { isBody: true };
    globalThis.document = createFakeDocument(fakeBody);
    const domModule = await import("./dom.ts");
    function resetDocument() {
        globalThis.document = previousDocument;
    }
    return { domModule, fakeBody, resetDocument };
}

async function assertTextBoxTargetIsTrueForTextElements() {
    // Scenario: isTextBoxTarget says true for every element where the user types or picks text.
    // Step: load the module with a fake page.
    const { domModule, resetDocument } = await loadDomModule();
    try {
        // Step: each text element kind gives true.
        assert.equal(domModule.isTextBoxTarget({ tagName: "INPUT", isContentEditable: false } as unknown as EventTarget), true);
        assert.equal(domModule.isTextBoxTarget({ tagName: "TEXTAREA", isContentEditable: false } as unknown as EventTarget), true);
        assert.equal(domModule.isTextBoxTarget({ tagName: "SELECT", isContentEditable: false } as unknown as EventTarget), true);
        assert.equal(domModule.isTextBoxTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget), true);
    }
    finally {
        resetDocument();
    }
}

async function assertTextBoxTargetIsFalseForPlainElement() {
    // Scenario: isTextBoxTarget says false for an element where the user cannot type.
    // Step: load the module with a fake page.
    const { domModule, resetDocument } = await loadDomModule();
    try {
        // Step: a plain div that is not editable gives false.
        assert.equal(domModule.isTextBoxTarget({ tagName: "DIV", isContentEditable: false } as unknown as EventTarget), false);
    }
    finally {
        resetDocument();
    }
}

async function assertDiagramViewTargetIsTrueForBody() {
    // Scenario: isDiagramViewTarget says true when the target is the page body.
    // Step: load the module with a fake page.
    const { domModule, fakeBody, resetDocument } = await loadDomModule();
    try {
        // Step: the body gives true.
        assert.equal(domModule.isDiagramViewTarget(fakeBody as unknown as EventTarget), true);
    }
    finally {
        resetDocument();
    }
}

async function assertDiagramViewTargetIsTrueForOutputBoxChild() {
    // Scenario: isDiagramViewTarget says true when the target is inside the output box.
    // Step: load the module with a fake page, where the output box holds one known child.
    const outputBoxChild = { isOutputBoxChild: true };
    const { domModule, resetDocument } = await loadDomModule();
    try {
        // Step: the child of the output box gives true.
        assert.equal(domModule.isDiagramViewTarget(outputBoxChild as unknown as EventTarget), true);
    }
    finally {
        resetDocument();
    }
}

async function assertDiagramViewTargetIsFalseOutsideOutputBox() {
    // Scenario: isDiagramViewTarget says false for an element that is not the body.
    // Also, the element is not in the output box.
    // Step: load the module with a fake page.
    const { domModule, resetDocument } = await loadDomModule();
    try {
        // Step: an unrelated element gives false.
        assert.equal(domModule.isDiagramViewTarget({ isOther: true } as unknown as EventTarget), false);
    }
    finally {
        resetDocument();
    }
}

test("test_isTextBoxTarget_is_true_for_input_textarea_select_and_editable_elements", assertTextBoxTargetIsTrueForTextElements);

test("test_isTextBoxTarget_is_false_for_a_plain_element", assertTextBoxTargetIsFalseForPlainElement);

test("test_isDiagramViewTarget_is_true_for_the_body", assertDiagramViewTargetIsTrueForBody);

test("test_isDiagramViewTarget_is_true_for_a_child_of_the_output_box", assertDiagramViewTargetIsTrueForOutputBoxChild);

test("test_isDiagramViewTarget_is_false_for_an_element_outside_the_output_box", assertDiagramViewTargetIsFalseOutsideOutputBox);
