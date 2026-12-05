import { test, mock } from "bun:test";
import assert from "node:assert/strict";

// A bun module mock lasts for the whole test run and breaks the test files after it.  So the scenarios run in a child process: this file starts itself with PHONE_HTML_TEST_CHILD set.
const isPhoneHtmlTestChild = process.env.PHONE_HTML_TEST_CHILD === "1";

function doNothing() {}

function createFakeElement() {
    return {
        innerHTML: "",
        scrollTop: 0,
        scrollHeight: 500,
        classList: { add: mock(doNothing) },
    };
}

const fakeHistoryBox = createFakeElement();
const fakeFooterBox = createFakeElement();
const fakeClickedElement = createFakeElement();

function findFakeElement(selector: string) {
    if (selector === "#phoneHistory")
        return fakeHistoryBox;
    if (selector === "#phoneFooter")
        return fakeFooterBox;
    if (selector.startsWith("[data-node-id="))
        return fakeClickedElement;
    return null;
}

const fakePhoneDiagramBox = {
    innerHTML: "",
    addEventListener: mock(doNothing),
    querySelector: findFakeElement,
};

const fakeState = {
    functionsOnly: false,
    phoneFocusUsesDecisionContext: false,
    phoneFocusNodeId: null as string | null,
    phonePreviewChoiceId: null as string | null,
    phoneStartNodeId: null as string | null,
    phoneClickedNodeId: null as string | null,
    phoneClickedAtMs: 0,
    filteredRouteView: null,
};

function createModuleFactory(moduleExports: object) {
    function createModule() {
        return moduleExports;
    }
    return createModule;
}

function installFakeModules() {
    mock.module("../../app/dom.ts", createModuleFactory({ codeBox: { value: "" }, phoneDiagramBox: fakePhoneDiagramBox }));
    mock.module("../../app/state.ts", createModuleFactory({ state: fakeState, phonePath: [] }));
    mock.module("./phone-resize.ts", createModuleFactory({}));
}

if (isPhoneHtmlTestChild)
    installFakeModules();
const phoneHtmlModule = isPhoneHtmlTestChild ? await import("./phone-html.ts") : null;
const parseModule = isPhoneHtmlTestChild ? await import("../../model/editor-graph-parse.ts") : null;
const scenarioTest = isPhoneHtmlTestChild ? test : test.skip;

async function assertPhoneHtmlScenariosPassInOwnProcess() {
    // Scenario: the renderPhone() scenarios below pass when this file runs as a child process.  Steps: this file starts itself with PHONE_HTML_TEST_CHILD set and an empty config, so no shared server starts.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", import.meta.path], { env: { ...process.env, PHONE_HTML_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

if (!isPhoneHtmlTestChild)
    test("test_renderPhone_scenarios_pass_in_their_own_process", assertPhoneHtmlScenariosPassInOwnProcess);

function resetFakes() {
    fakePhoneDiagramBox.innerHTML = "";
    fakeHistoryBox.scrollTop = 0;
    fakeFooterBox.scrollTop = 0;
    fakeClickedElement.classList.add.mockClear();
    fakeState.phoneClickedNodeId = null;
    fakeState.phoneClickedAtMs = 0;
}

function parseOneQuestionGraph() {
    return parseModule!.parseEditorGraph('flowchart TD\n  Q_ONE["Question"]\n  C_A["Alpha"]\n  C_B["Beta"]').graph;
}

function renderOneQuestionPhone() {
    const graph = parseOneQuestionGraph();
    phoneHtmlModule!.renderPhone([["Q_ONE", "C_A"], ["Q_ONE", "C_B"]], graph);
}

function assertPhoneShowsStartPromptForTwoStartNodes() {
    // Scenario: two start nodes and no click give the start prompt after the top bar, and no rows.  Steps:
    resetFakes();
    // the diagram has two start nodes.
    const graph = parseModule!.parseEditorGraph('flowchart TD\n  A["Alpha"]\n  B["Beta"]\n  C["Gamma"]').graph;
    // renderPhone() runs.
    phoneHtmlModule!.renderPhone([["A", "C"], ["B", "C"]], graph);
    // the phone shows the start prompt and no history box.
    assert.ok(fakePhoneDiagramBox.innerHTML.includes('id="phoneStartPrompt"'));
    assert.ok(!fakePhoneDiagramBox.innerHTML.includes('id="phoneHistory"'));
}

scenarioTest("test_renderPhone_shows_the_start_prompt_for_two_start_nodes", assertPhoneShowsStartPromptForTwoStartNodes);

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

scenarioTest("test_renderPhone_puts_the_open_question_in_the_footer", assertPhoneShowsOpenQuestionInFooter);

function assertPhoneScrollsBothBoxesToBottom() {
    // Scenario: after drawing rows, the history box and the footer box scroll to their bottom.  Steps:
    resetFakes();
    // renderPhone() runs.
    renderOneQuestionPhone();
    // both boxes have scrollTop equal to scrollHeight.
    assert.equal(fakeHistoryBox.scrollTop, fakeHistoryBox.scrollHeight);
    assert.equal(fakeFooterBox.scrollTop, fakeFooterBox.scrollHeight);
}

scenarioTest("test_renderPhone_scrolls_both_boxes_to_the_bottom", assertPhoneScrollsBothBoxesToBottom);

function assertRecentClickMarksTheClickedNode() {
    // Scenario: a click less than 3 seconds ago adds the phone-clicked class to the clicked node.  Steps:
    resetFakes();
    // a node was clicked just now.
    fakeState.phoneClickedNodeId = "Q_ONE";
    fakeState.phoneClickedAtMs = Date.now();
    // renderPhone() runs.
    renderOneQuestionPhone();
    // the clicked node gets the class.
    assert.deepEqual(fakeClickedElement.classList.add.mock.calls, [["phone-clicked"]]);
}

scenarioTest("test_renderPhone_marks_a_node_clicked_a_moment_ago", assertRecentClickMarksTheClickedNode);

function assertOldClickDoesNotMarkTheClickedNode() {
    // Scenario: a click more than 3 seconds ago does not add the phone-clicked class.  Steps:
    resetFakes();
    // a node was clicked 10 seconds ago.
    fakeState.phoneClickedNodeId = "Q_ONE";
    fakeState.phoneClickedAtMs = Date.now() - 10000;
    // renderPhone() runs.
    renderOneQuestionPhone();
    // no node gets the class.
    assert.equal(fakeClickedElement.classList.add.mock.calls.length, 0);
}

scenarioTest("test_renderPhone_does_not_mark_a_node_clicked_long_ago", assertOldClickDoesNotMarkTheClickedNode);

function assertCopyListenerIsTheSameFunctionOnEveryRender() {
    // Scenario: every renderPhone() adds the same capture click listener, so the page keeps only one.  Steps:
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

scenarioTest("test_renderPhone_adds_the_same_copy_listener_on_every_render", assertCopyListenerIsTheSameFunctionOnEveryRender);
