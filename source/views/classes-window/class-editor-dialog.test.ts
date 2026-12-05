import { expect, mock, test } from "bun:test";

const fakeCancelButton = new EventTarget();
let closeCount = 0;
const fakeDialog = { close: () => {
    closeCount += 1;
} };
mock.module("../../app/dom.ts", () => ({ classEditorCancelBtn: fakeCancelButton, classEditorDialog: fakeDialog }));
await import("./class-editor-dialog.ts");

test("test_cancel_button_click_closes_the_class_editor_dialog", () => {
    // Scenario: importing the module binds Cancel, and clicking Cancel closes the dialog.
    expect(closeCount).toBe(0);
    // click Cancel.
    fakeCancelButton.dispatchEvent(new Event("click"));
    // the dialog closes once.
    expect(closeCount).toBe(1);
});
