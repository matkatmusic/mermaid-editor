import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeButton {
    type: string;
    className: string;
    dataset: Record<string, string>;
    textContent: string;
}

const fakeChoices = { children: [] as FakeButton[], replaceChildren: (...buttons: FakeButton[]) => {
    fakeChoices.children = buttons;
} };
const fakeDialog = { opened: false, showModal: () => {
    fakeDialog.opened = true;
}, close: () => {
    fakeDialog.opened = false;
} };
const fakeCancelButton = { listeners: [] as (() => void)[], addEventListener: (_name: string, listener: () => void) => {
    if (!fakeCancelButton.listeners.includes(listener))
        fakeCancelButton.listeners.push(listener);
} };

mock.module("../../app/dom.ts", () => ({
    walkBackChoices: fakeChoices,
    walkBackDialog: fakeDialog,
    walkBackCancelBtn: fakeCancelButton,
}));
(globalThis as unknown as { document: unknown }).document = {
    createElement: () => ({ type: "", className: "", dataset: {}, textContent: "" }),
};

const walkBackDialog = await import("./walk-back-dialog.ts");

function createFakeGraph(): never {
    const nodes = new Map([["a", { label: "Alpha" }], ["b", { label: "" }]]);
    return { nodes } as never;
}

test("test_openWalkBackDialog_makes_one_button_per_parent_and_opens_dialog", () => {
    // Scenario: each parent id gets a choice button; a blank label shows the id.
    walkBackDialog.openWalkBackDialog(createFakeGraph(), ["a", "b"]);
    assert.equal(fakeChoices.children.length, 2);
    assert.equal(fakeChoices.children[0].dataset.nodeId, "a");
    assert.equal(fakeChoices.children[0].textContent, "Alpha");
    assert.equal(fakeChoices.children[1].textContent, "b");
    assert.equal(fakeDialog.opened, true);
});

test("test_openWalkBackDialog_cancel_click_closes_dialog_with_one_listener", () => {
    // Scenario: opening twice keeps one cancel listener, and it closes the dialog.
    walkBackDialog.openWalkBackDialog(createFakeGraph(), ["a"]);
    assert.equal(fakeCancelButton.listeners.length, 1);
    fakeCancelButton.listeners[0]();
    assert.equal(fakeDialog.opened, false);
});
