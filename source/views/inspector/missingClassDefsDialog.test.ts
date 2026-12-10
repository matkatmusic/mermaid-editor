import { test, mock } from "bun:test";
import assert from "node:assert/strict";

function createFakeDom() {
    const fakeNames = { textContent: "" };
    const fakeDialog = { returnValue: "", opened: false, closeListener: (() => {}) as () => void, addEventListener: (_name: string, listener: () => void) => {
        fakeDialog.closeListener = listener;
    }, showModal: () => {
        fakeDialog.opened = true;
    } };
    return { fakeNames, fakeDialog };
}

async function loadDialogWithFakeDom() {
    const fakeDom = createFakeDom();
    function getFakeDomModule() {
        return { missingClassDefsDialog: fakeDom.fakeDialog, missingClassDefsNames: fakeDom.fakeNames };
    }
    mock.module("../../app/dom.ts", getFakeDomModule);
    // A new query string gives a new module instance that reads these fakes.
    const dialogModule = await import(`./missingClassDefsDialog.ts?fake=${Math.random()}`);
    return { dialogModule, ...fakeDom };
}

async function test_openMissingClassDefsDialog_names_the_missing_classes_and_opens_dialog() {
    // Scenario: the dialog text lists the names and the dialog opens with no earlier answer.
    const { dialogModule, fakeDialog, fakeNames } = await loadDialogWithFakeDom();
    fakeDialog.returnValue = "yes";
    dialogModule.openMissingClassDefsDialog(["Decision", "No-path"]);
    assert.equal(fakeNames.textContent, "Decision, No-path");
    assert.equal(fakeDialog.opened, true);
    assert.equal(fakeDialog.returnValue, "");
}

async function assertDialogAnswersWithReturnValue(returnValue: string, expectedAnswer: string) {
    const { dialogModule, fakeDialog } = await loadDialogWithFakeDom();
    const answerPromise = dialogModule.openMissingClassDefsDialog(["Decision"]);
    fakeDialog.returnValue = returnValue;
    fakeDialog.closeListener();
    assert.equal(await answerPromise, expectedAnswer);
}

async function test_openMissingClassDefsDialog_answers_yes_for_the_yes_button() {
    await assertDialogAnswersWithReturnValue("yes", "yes");
}

async function test_openMissingClassDefsDialog_answers_do_not_ask_again_for_the_never_button() {
    await assertDialogAnswersWithReturnValue("never", "never");
}

async function test_openMissingClassDefsDialog_answers_no_when_escape_leaves_no_value() {
    await assertDialogAnswersWithReturnValue("", "no");
}

test("test_openMissingClassDefsDialog_names_the_missing_classes_and_opens_dialog", test_openMissingClassDefsDialog_names_the_missing_classes_and_opens_dialog);
test("test_openMissingClassDefsDialog_answers_yes_for_the_yes_button", test_openMissingClassDefsDialog_answers_yes_for_the_yes_button);
test("test_openMissingClassDefsDialog_answers_do_not_ask_again_for_the_never_button", test_openMissingClassDefsDialog_answers_do_not_ask_again_for_the_never_button);
test("test_openMissingClassDefsDialog_answers_no_when_escape_leaves_no_value", test_openMissingClassDefsDialog_answers_no_when_escape_leaves_no_value);
