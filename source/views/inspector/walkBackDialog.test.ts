import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeButton {
    type: string;
    className: string;
    dataset: Record<string, string>;
    textContent: string;
}

function createFakeCancelButton() {
    const fakeCancelButton = { listeners: [] as (() => void)[], addEventListener: (_name: string, listener: () => void) => {
        const alreadyListening = fakeCancelButton.listeners.includes(listener);
        if (!alreadyListening)
            fakeCancelButton.listeners.push(listener);
    } };
    return fakeCancelButton;
}

function createFakeDom() {
    const fakeChoices = { children: [] as FakeButton[], replaceChildren: (...buttons: FakeButton[]) => {
        fakeChoices.children = buttons;
    } };
    const fakeDialog = { opened: false, showModal: () => {
        fakeDialog.opened = true;
    }, close: () => {
        fakeDialog.opened = false;
    } };
    const fakeCancelButton = createFakeCancelButton();
    return { fakeChoices, fakeDialog, fakeCancelButton };
}

function createFakeButton(): FakeButton {
    return { type: "", className: "", dataset: {}, textContent: "" };
}

function createFakeGraph(): never {
    const nodes = new Map([["a", { label: "Alpha" }], ["b", { label: "" }]]);
    return { nodes } as never;
}

async function loadWalkBackDialogWithFakeDom() {
    const fakeDom = createFakeDom();
    function getFakeDomModule() {
        return {
            walkBackChoices: fakeDom.fakeChoices,
            walkBackDialog: fakeDom.fakeDialog,
            walkBackCancelBtn: fakeDom.fakeCancelButton,
        };
    }
    mock.module("../../app/dom.ts", getFakeDomModule);
    (globalThis as unknown as { document: unknown }).document = { createElement: createFakeButton };
    // A new query string gives a new module instance that reads these fakes.
    const walkBackDialog = await import(`./walkBackDialog.ts?fake=${Math.random()}`);
    return { walkBackDialog, ...fakeDom };
}

async function test_openWalkBackDialog_makes_one_button_per_parent_and_opens_dialog() {
    // Scenario: each parent id gets a choice button; a blank label shows the id.
    const { walkBackDialog, fakeChoices, fakeDialog } = await loadWalkBackDialogWithFakeDom();
    walkBackDialog.openWalkBackDialog(createFakeGraph(), ["a", "b"]);
    assert.equal(fakeChoices.children.length, 2);
    assert.equal(fakeChoices.children[0].dataset.nodeId, "a");
    assert.equal(fakeChoices.children[0].textContent, "Alpha");
    assert.equal(fakeChoices.children[1].textContent, "b");
    assert.equal(fakeDialog.opened, true);
}

async function test_openWalkBackDialog_cancel_click_closes_dialog_with_one_listener() {
    // Scenario: opening twice keeps one cancel listener, and it closes the dialog.
    const { walkBackDialog, fakeDialog, fakeCancelButton } = await loadWalkBackDialogWithFakeDom();
    walkBackDialog.openWalkBackDialog(createFakeGraph(), ["a"]);
    assert.equal(fakeCancelButton.listeners.length, 1);
    fakeCancelButton.listeners[0]();
    assert.equal(fakeDialog.opened, false);
}

test("test_openWalkBackDialog_makes_one_button_per_parent_and_opens_dialog", test_openWalkBackDialog_makes_one_button_per_parent_and_opens_dialog);
test("test_openWalkBackDialog_cancel_click_closes_dialog_with_one_listener", test_openWalkBackDialog_cancel_click_closes_dialog_with_one_listener);
