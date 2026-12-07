import { expect, mock, test } from "bun:test";

function createFakeRow() {
    return { hidden: true };
}

class FakeSubgraphInspectorDom {
    private static instance: FakeSubgraphInspectorDom | undefined;
    readonly nodeInspector = createFakeRow();
    readonly nodeKindRow = createFakeRow();
    readonly nodeNotesRow = createFakeRow();
    readonly nodeClassRow = createFakeRow();
    readonly nodeLevelRow = createFakeRow();
    readonly destinationRow = createFakeRow();
    readonly nodeInspectorActions = createFakeRow();
    readonly nodeInspectorRemovalPreview = createFakeRow();
    readonly nodeInspectorControls = createFakeRow();
    readonly nodeInspectorTitle = { textContent: "" };
    readonly nodeInspectorDismissBtn = { textContent: "" };
    readonly nodeNameInput = { value: "" };
    readonly nodeTextInput = { value: "", style: { textAlign: "center" } };
    readonly renderNameCheckCalls: unknown[] = [];
    readonly renderClassPickerCalls: unknown[] = [];

    private constructor() {}

    static getInstance(): FakeSubgraphInspectorDom {
        if (FakeSubgraphInspectorDom.instance === undefined) {
            FakeSubgraphInspectorDom.instance = new FakeSubgraphInspectorDom();
        }
        return FakeSubgraphInspectorDom.instance;
    }
}

function createFakeDomModule() {
    const fakeDom = FakeSubgraphInspectorDom.getInstance();
    return {
        destinationRow: fakeDom.destinationRow,
        nodeClassRow: fakeDom.nodeClassRow,
        nodeInspector: fakeDom.nodeInspector,
        nodeInspectorActions: fakeDom.nodeInspectorActions,
        nodeInspectorControls: fakeDom.nodeInspectorControls,
        nodeInspectorDismissBtn: fakeDom.nodeInspectorDismissBtn,
        nodeInspectorRemovalPreview: fakeDom.nodeInspectorRemovalPreview,
        nodeInspectorTitle: fakeDom.nodeInspectorTitle,
        nodeKindRow: fakeDom.nodeKindRow,
        nodeLevelRow: fakeDom.nodeLevelRow,
        nodeNameInput: fakeDom.nodeNameInput,
        nodeNotesRow: fakeDom.nodeNotesRow,
        nodeTextInput: fakeDom.nodeTextInput,
    };
}

function executeNothing() {}

function recordRenderClassPickerCall(subgraph: unknown) {
    return FakeSubgraphInspectorDom.getInstance().renderClassPickerCalls.push(subgraph);
}

function recordRenderNameCheckCall(check: unknown) {
    return FakeSubgraphInspectorDom.getInstance().renderNameCheckCalls.push(check);
}

function createFakeClassModule() {
    return { renderClassPicker: recordRenderClassPickerCall };
}

function createFakeNameCheckModule() {
    return { renderNameCheck: recordRenderNameCheckCall };
}

function createFakeFocusModule() {
    return { updateNodeInspectorPosition: executeNothing };
}

function createFakeResizeModule() {
    return { applyInspectorExtraHeight: executeNothing };
}

async function loadSubgraphInspectorWithFakeDom() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("./nodeInspectorClass.ts", createFakeClassModule);
    mock.module("./nodeInspectorNameCheck.ts", createFakeNameCheckModule);
    mock.module("./nodeInspectorFocus.ts", createFakeFocusModule);
    mock.module("./inspectorResize.ts", createFakeResizeModule);
    return await import("./nodeInspectorSubgraph.ts");
}

async function assertRenderSubgraphInspectorShowsOnlyTheSubgraphRows() {
    // Scenario: rendering a subgraph shows the inspector, the class row, and the controls, and hides the other rows.
    const fakeDom = FakeSubgraphInspectorDom.getInstance();
    const subgraphInspector = await loadSubgraphInspectorWithFakeDom();
    const subgraph = { id: "SG_ONE", label: "Title", lineIndex: 0 };
    // render the subgraph with a graph that holds it.
    subgraphInspector.renderSubgraphInspector(subgraph, { lines: ["subgraph SG_ONE [Title]", "end"], nodes: new Map() } as never);
    // the inspector, class row, and controls are visible.
    expect(fakeDom.nodeInspector.hidden).toBe(false);
    expect(fakeDom.nodeClassRow.hidden).toBe(false);
    expect(fakeDom.nodeInspectorControls.hidden).toBe(false);
    // the kind, notes, level, destination, actions, and removal rows are hidden.
    expect(fakeDom.nodeKindRow.hidden).toBe(true);
    expect(fakeDom.nodeNotesRow.hidden).toBe(true);
    expect(fakeDom.nodeLevelRow.hidden).toBe(true);
    expect(fakeDom.destinationRow.hidden).toBe(true);
    expect(fakeDom.nodeInspectorActions.hidden).toBe(true);
    expect(fakeDom.nodeInspectorRemovalPreview.hidden).toBe(true);
    // the class picker renders for this subgraph.
    expect(fakeDom.renderClassPickerCalls).toContain(subgraph);
}

async function assertRenderSubgraphInspectorFillsTheFields() {
    // Scenario: rendering a subgraph fills the title, button, name input, and text input.
    const fakeDom = FakeSubgraphInspectorDom.getInstance();
    const subgraphInspector = await loadSubgraphInspectorWithFakeDom();
    // render a subgraph with the id SG_ONE and the title Title.
    subgraphInspector.renderSubgraphInspector({ id: "SG_ONE", label: "Title", lineIndex: 0 }, { lines: ["subgraph SG_ONE [Title]", "end"], nodes: new Map() } as never);
    // the title and button texts are set.
    expect(fakeDom.nodeInspectorTitle.textContent).toBe("Subgraph");
    expect(fakeDom.nodeInspectorDismissBtn.textContent).toBe("Close");
    // the name input holds the id without its prefix.
    expect(fakeDom.nodeNameInput.value).toBe("ONE");
    // the text input holds the title with no text alignment.
    expect(fakeDom.nodeTextInput.value).toBe("Title");
    expect(fakeDom.nodeTextInput.style.textAlign).toBe("");
    // the name check ran.
    expect(fakeDom.renderNameCheckCalls.length).toBeGreaterThan(0);
}

test("test_renderSubgraphInspector_showsOnlyTheSubgraphRows", assertRenderSubgraphInspectorShowsOnlyTheSubgraphRows);
test("test_renderSubgraphInspector_fillsTheFields", assertRenderSubgraphInspectorFillsTheFields);
