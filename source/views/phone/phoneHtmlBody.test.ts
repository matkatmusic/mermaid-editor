import { test } from "bun:test";
import assert from "node:assert/strict";
import { assertPhoneHtmlScenariosPassInOwnProcess, fakePhoneDiagramBox, isPhoneHtmlTestChild, renderOneQuestionPhone, resetFakes } from "./phone-html-test-fakes.ts";

function assertPhoneShowsOpenQuestionInFooterInOwnProcess() {
    if (!isPhoneHtmlTestChild)
        return assertPhoneHtmlScenariosPassInOwnProcess(import.meta.path);
    return assertPhoneShowsOpenQuestionInFooter();
}

function assertPhoneShowsOpenQuestionInFooter() {
    // Scenario: one start node with an open question puts the question in the footer and the history stays empty.  Steps:
    resetFakes();
    // renderPhone() runs for a question with two choices.
    renderOneQuestionPhone();
    // the history box is empty.
    assert.ok(fakePhoneDiagramBox.innerHTML.includes('<div id="phoneHistory"></div>'));
    // the footer box holds the question and its choices.
    assert.ok(fakePhoneDiagramBox.innerHTML.includes('<div id="phoneFooter">'));
    assert.ok(fakePhoneDiagramBox.innerHTML.includes('data-choose="C_A"'));
    assert.ok(fakePhoneDiagramBox.innerHTML.includes('data-choose="C_B"'));
}

test("test_renderPhone_puts_the_open_question_in_the_footer", assertPhoneShowsOpenQuestionInFooterInOwnProcess);
