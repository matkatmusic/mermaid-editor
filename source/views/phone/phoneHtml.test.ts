import { test } from "bun:test";
import assert from "node:assert/strict";
import { assertPhoneHtmlScenariosPassInOwnProcess, fakeClickedElement, fakeFooterBox, fakeHistoryBox, fakePhoneDiagramBox, fakeState, isPhoneHtmlTestChild, parseModule, phoneHtmlModule, renderOneQuestionPhone, resetFakes, scenarioTest } from "./phoneHtmlTestFakes.ts";

function assertRenderPhoneScenariosPassInOwnProcess() {
    return assertPhoneHtmlScenariosPassInOwnProcess(import.meta.path);
}

function assertPhoneShowsStartPromptForTwoStartNodes() {
    resetFakes();
    // the diagram has two start nodes.
    const graph = parseModule!.parseEditorGraph('flowchart TD\n  A["Alpha"]\n  B["Beta"]\n  C["Gamma"]').graph;
    // renderPhone() runs.
    phoneHtmlModule!.renderPhone([["A", "C"], ["B", "C"]], graph);
    // the phone shows the start prompt and no history box.
    assert.ok(fakePhoneDiagramBox.innerHTML.includes('id="phoneStartPrompt"'));
    assert.ok(!fakePhoneDiagramBox.innerHTML.includes('id="phoneHistory"'));
}

function assertPhoneScrollsBothBoxesToBottom() {
    resetFakes();
    // renderPhone() runs.
    renderOneQuestionPhone();
    // both boxes have scrollTop equal to scrollHeight.
    assert.equal(fakeHistoryBox.scrollTop, fakeHistoryBox.scrollHeight);
    assert.equal(fakeFooterBox.scrollTop, fakeFooterBox.scrollHeight);
}

function assertRecentClickMarksTheClickedNode() {
    resetFakes();
    // a node was clicked just now.
    fakeState.phoneClickedNodeId = "Q_ONE";
    fakeState.phoneClickedAtMs = Date.now();
    // renderPhone() runs.
    renderOneQuestionPhone();
    // the clicked node gets the class.
    assert.deepEqual(fakeClickedElement.classList.add.mock.calls, [["phone-clicked"]]);
}

function assertOldClickDoesNotMarkTheClickedNode() {
    resetFakes();
    // a node was clicked 10 seconds ago.
    fakeState.phoneClickedNodeId = "Q_ONE";
    fakeState.phoneClickedAtMs = Date.now() - 10000;
    // renderPhone() runs.
    renderOneQuestionPhone();
    // no node gets the class.
    assert.equal(fakeClickedElement.classList.add.mock.calls.length, 0);
}

function assertCopyListenerIsTheSameFunctionOnEveryRender() {
    resetFakes();
    fakePhoneDiagramBox.addEventListener.mockClear();
    // renderPhone() runs twice.
    renderOneQuestionPhone();
    renderOneQuestionPhone();
    // both calls add a click listener in the capture phase with the same function.
    const calls = fakePhoneDiagramBox.addEventListener.mock.calls as unknown as [string, unknown, boolean][];
    assert.equal(calls.length, 2);
    assert.equal(calls[0][0], "click");
    assert.equal(calls[0][2], true);
    assert.equal(calls[0][1], calls[1][1]);
}

function main() {
    if (!isPhoneHtmlTestChild)
        test("test_renderPhone_scenarios_pass_in_their_own_process", assertRenderPhoneScenariosPassInOwnProcess);
    scenarioTest("test_renderPhone_shows_the_start_prompt_for_two_start_nodes", assertPhoneShowsStartPromptForTwoStartNodes);
    scenarioTest("test_renderPhone_scrolls_both_boxes_to_the_bottom", assertPhoneScrollsBothBoxesToBottom);
    scenarioTest("test_renderPhone_marks_a_node_clicked_a_moment_ago", assertRecentClickMarksTheClickedNode);
    scenarioTest("test_renderPhone_does_not_mark_a_node_clicked_long_ago", assertOldClickDoesNotMarkTheClickedNode);
    scenarioTest("test_renderPhone_adds_the_same_copy_listener_on_every_render", assertCopyListenerIsTheSameFunctionOnEveryRender);
}

if (import.meta.main) {
    main();
}
