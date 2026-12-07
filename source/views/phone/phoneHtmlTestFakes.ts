import { test, mock } from "bun:test";
import assert from "node:assert/strict";

// A bun module mock lasts the whole test run, so the scenarios run in a child process.
// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts and phoneHtmlBody.test.ts import this value by name, and a change would edit files outside this job
export const isPhoneHtmlTestChild =process.env.PHONE_HTML_TEST_CHILD === "1";

function executeNothing() {}

function createFakeElement() {
    return {
        innerHTML: "",
        scrollTop: 0,
        scrollHeight: 500,
        classList: { add: mock(executeNothing) },
    };
}

// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
export const fakeHistoryBox = createFakeElement();
// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
export const fakeFooterBox = createFakeElement();
// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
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

// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts and phoneHtmlBody.test.ts import this value by name, and a change would edit files outside this job
export const fakePhoneDiagramBox = {
    innerHTML: "",
    addEventListener: mock(executeNothing),
    querySelector: findFakeElement,
};

// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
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
    const fakePhonePath: string[] = [];
    function getState() {
        return fakeState;
    }
    function getPhonePath() {
        return fakePhonePath;
    }
    mock.module("../../app/dom.ts", createModuleFactory({ codeBox: { value: "" }, phoneDiagramBox: fakePhoneDiagramBox }));
    // mock.module("../../app/state.ts", createModuleFactory({ state: fakeState, phonePath: [] }));
    mock.module("../../app/state.ts", createModuleFactory({ getState, getPhonePath }));
    mock.module("./phoneResize.ts", createModuleFactory({}));
}

// eslint-disable-next-line no-restricted-syntax -- the mocks must exist before the dynamic imports below run
if (isPhoneHtmlTestChild)
    installFakeModules();
// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
export const phoneHtmlModule = isPhoneHtmlTestChild ? await import("./phoneHtml.ts") : null;
// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
export const parseModule = isPhoneHtmlTestChild ? await import("../../model/editorGraphParse.ts") : null;
// eslint-disable-next-line no-restricted-syntax -- phoneHtml.test.ts imports this value by name, and a change would edit files outside this job
export const scenarioTest =isPhoneHtmlTestChild ? test : test.skip;

export async function assertPhoneHtmlScenariosPassInOwnProcess(testFilePath: string) {
    // Scenario: renderPhone() scenarios pass in a child process.  Step: the child gets PHONE_HTML_TEST_CHILD and an empty config.  An empty config starts no shared server.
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
