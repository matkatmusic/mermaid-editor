import { expect, mock, test } from "bun:test";

function applyNothing() {}

function getEmptyEditorGraph() {
    return { nodes: new Map() };
}

function createFakeDom(selectedSubgraphId: string | null) {
    const fakeNodeNameCheck = { textContent: "", classList: { toggle: mock(applyNothing) } };
    const fakeNodeCopyIdBtn = { hidden: false, dataset: {} as Record<string, string> };
    const fakeNodeNameInput = { value: "", selectionStart: 0, selectionEnd: 0, setSelectionRange: mock(applyNothing), addEventListener: mock(applyNothing) };
    const domModule = { nodeCopyIdBtn: fakeNodeCopyIdBtn, nodeInspector: { hidden: false }, nodeNameCheck: fakeNodeNameCheck, nodeNameInput: fakeNodeNameInput };
    const stateModule = { state: { selectedSubgraphId, selectedEditorNodeId: null } };
    return { fakeNodeNameCheck, fakeNodeCopyIdBtn, fakeNodeNameInput, domModule, stateModule };
}

function registerFakeModules(fakeDom: ReturnType<typeof createFakeDom>) {
    function getFakeDomModule() {
        return fakeDom.domModule;
    }
    function getFakeStateModule() {
        return fakeDom.stateModule;
    }
    function getFakeEditorGraphModule() {
        return { getEditorGraph: getEmptyEditorGraph };
    }
    mock.module("../../app/dom.ts", getFakeDomModule);
    mock.module("../../app/state.ts", getFakeStateModule);
    mock.module("../../model/editorGraph.ts", getFakeEditorGraphModule);
}

async function loadNameCheckWithFakeDom(selectedSubgraphId: string | null) {
    const fakeDom = createFakeDom(selectedSubgraphId);
    registerFakeModules(fakeDom);
    // A new query string gives a new module instance that reads these fakes.
    const nameCheck = await import(`./nodeInspectorNameCheck.ts?fake=${Math.random()}`);
    return { nameCheck, ...fakeDom };
}

async function assertShowNameCheckShowsTheFullIdAndKeepsTheCopyButton() {
    // Scenario: a good name check shows the full id and keeps the copy button visible.
    // load the module with a fake page.
    const { nameCheck, fakeNodeNameCheck, fakeNodeCopyIdBtn } = await loadNameCheckWithFakeDom(null);
    // show a check that holds a full id.
    nameCheck.renderNameCheck({ fullId: "Q_ONE" });
    // the check text shows the full id.
    expect(fakeNodeNameCheck.textContent).toBe("result: Q_ONE");
    // the copy button is visible and holds the id.
    expect(fakeNodeCopyIdBtn.hidden).toBe(false);
    expect(fakeNodeCopyIdBtn.dataset.fullId).toBe("Q_ONE");
}

async function assertShowNameCheckShowsTheErrorAndHidesTheCopyButton() {
    // Scenario: a failed name check shows the error text and hides the copy button.
    // load the module with a fake page.
    const { nameCheck, fakeNodeNameCheck, fakeNodeCopyIdBtn } = await loadNameCheckWithFakeDom(null);
    // show a check that holds an error.
    nameCheck.renderNameCheck({ error: "bad name" });
    // the check text shows the error.
    expect(fakeNodeNameCheck.textContent).toBe("bad name");
    // the copy button is hidden and holds no id.
    expect(fakeNodeCopyIdBtn.hidden).toBe(true);
    expect(fakeNodeCopyIdBtn.dataset.fullId).toBe("");
}

async function assertNormalizeNodeNameFormatUppercasesAndReplacesSpaces() {
    // Scenario: a node name typed as "q one" becomes "Q_ONE" and the cursor stays.
    // load the module with a fake page and no selected subgraph.
    const { nameCheck, fakeNodeNameInput } = await loadNameCheckWithFakeDom(null);
    // the box holds "q one" with the cursor at 3.
    fakeNodeNameInput.value = "q one";
    fakeNodeNameInput.selectionStart = 3;
    fakeNodeNameInput.selectionEnd = 3;
    // normalize the name.
    nameCheck.normalizeNodeNameFormat();
    // the box holds "Q_ONE" and the cursor is set again at 3.
    expect(fakeNodeNameInput.value).toBe("Q_ONE");
    expect(fakeNodeNameInput.setSelectionRange).toHaveBeenCalledWith(3, 3);
}

async function assertNormalizeNodeNameFormatLeavesASubgraphIdAlone() {
    // Scenario: with a subgraph selected, the typed text stays as it is.
    // load the module with a fake page and a selected subgraph.
    const { nameCheck, fakeNodeNameInput } = await loadNameCheckWithFakeDom("sub1");
    // the box holds "my Id".
    fakeNodeNameInput.value = "my Id";
    // normalize the name.
    nameCheck.normalizeNodeNameFormat();
    // the box is unchanged.
    expect(fakeNodeNameInput.value).toBe("my Id");
}

async function assertRegisterNodeNameFormatListenerListensToInput() {
    // Scenario: registering adds the normalize function as the input listener of the name box.
    // load the module with a fake page.
    const { nameCheck, fakeNodeNameInput } = await loadNameCheckWithFakeDom(null);
    // register the listener.
    nameCheck.registerNodeNameFormatListener();
    // the box got the normalize function as its input listener.
    expect(fakeNodeNameInput.addEventListener).toHaveBeenCalledWith("input", nameCheck.normalizeNodeNameFormat);
}

test("test_renderNameCheck_shows_the_full_id_and_keeps_the_copy_button", assertShowNameCheckShowsTheFullIdAndKeepsTheCopyButton);
test("test_renderNameCheck_shows_the_error_and_hides_the_copy_button", assertShowNameCheckShowsTheErrorAndHidesTheCopyButton);
test("test_normalizeNodeNameFormat_uppercases_and_replaces_spaces", assertNormalizeNodeNameFormatUppercasesAndReplacesSpaces);
test("test_normalizeNodeNameFormat_leaves_a_subgraph_id_alone", assertNormalizeNodeNameFormatLeavesASubgraphIdAlone);
test("test_registerNodeNameFormatListener_listens_to_input", assertRegisterNodeNameFormatListenerListensToInput);
