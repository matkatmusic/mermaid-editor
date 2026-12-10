import { expect, mock, test } from "bun:test";

function createFakeDomModule(fakeCancelButton: EventTarget, closeCounter: { count: number }) {
    function closeFakeDialog() {
        closeCounter.count += 1;
    }
    return { classEditorCancelBtn: fakeCancelButton, classEditorDialog: { close: closeFakeDialog } };
}

async function assertCancelButtonClickClosesTheClassEditorDialog() {
    // Scenario: importing the module binds Cancel, and clicking Cancel closes the dialog.
    const fakeCancelButton = new EventTarget();
    const closeCounter = { count: 0 };
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakeCancelButton, closeCounter));
    await import("./classEditorDialog.ts");
    expect(closeCounter.count).toBe(0);
    // click Cancel.
    fakeCancelButton.dispatchEvent(new Event("click"));
    // the dialog closes once.
    expect(closeCounter.count).toBe(1);
}

test("test_cancel_button_click_closes_the_class_editor_dialog", assertCancelButtonClickClosesTheClassEditorDialog);
