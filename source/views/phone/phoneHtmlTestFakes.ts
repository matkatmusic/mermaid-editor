import { test, mock } from "bun:test";
import assert from "node:assert/strict";

// A bun module mock lasts for the whole test run.
// It breaks the test files after it.
// So the scenarios run in a child process.
// The child starts with PHONE_HTML_TEST_CHILD set.
export const isPhoneHtmlTestChild = process.env.PHONE_HTML_TEST_CHILD === "1";

function executeNothing() {}

function createFakeElement() {
    return {
        innerHTML: "",
        scrollTop: 0,
        scrollHeight: 500,
        classList: { add: mock(executeNothing) },
    };
}

export const fakeHistoryBox = createFakeElement();
export const fakeFooterBox = createFakeElement();
export const fakeClickedElement = createFakeElement();

function findFakeElement(selector: string) {
    if (selector === "#phoneHistory")
        return fakeHistoryBox;
    if (selector === "#phoneFooter")
        return fakeFooterBox;
    const isNodeIdSelector = selector.startsWith("[data-node-id=");
    if (isNodeIdSelector)
        return fakeClickedElement;
    return null;
}

export const fakePhoneDiagramBox = {
    innerHTML: "",
    addEventListener: mock(executeNothing),
    querySelector: findFakeElement,
};

export const fakeState = {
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
    mock.module("./phoneResize.ts", createModuleFactory({}));
}

if (isPhoneHtmlTestChild)
    installFakeModules();
export const phoneHtmlModule = isPhoneHtmlTestChild ? await import("./phoneHtml.ts") : null;
export const parseModule = isPhoneHtmlTestChild ? await import("../../model/editorGraphParse.ts") : null;
export const scenarioTest = isPhoneHtmlTestChild ? test : test.skip;

export async function assertPhoneHtmlScenariosPassInOwnProcess(testFilePath: string) {
    // Scenario: the renderPhone() scenarios pass when the test file runs as a child process.
    // Steps: the child starts with PHONE_HTML_TEST_CHILD set and an empty config.
    // So no shared server starts.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", testFilePath], { env: { ...process.env, PHONE_HTML_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

export function resetFakes() {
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

export function renderOneQuestionPhone() {
    const graph = parseOneQuestionGraph();
    phoneHtmlModule!.renderPhone([["Q_ONE", "C_A"], ["Q_ONE", "C_B"]], graph);
}
