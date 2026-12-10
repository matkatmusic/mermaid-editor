import { expect, mock, test } from "bun:test";

function createFakeRow() {
    return { hidden: true };
}

class FakeSubgraphInspectorDom {
    private static instance: FakeSubgraphInspectorDom | undefined;
    public readonly nodeInspector = createFakeRow();
    public readonly nodeKindRow = createFakeRow();
    public readonly nodeNotesRow = createFakeRow();
    public readonly nodeClassRow = createFakeRow();
    public readonly nodeLevelRow = createFakeRow();
    public readonly destinationRow = createFakeRow();
    public readonly nodeInspectorActions = createFakeRow();
    public readonly nodeInspectorRemovalPreview = createFakeRow();
    public readonly nodeInspectorControls = createFakeRow();
    public readonly nodeInspectorTitle = { textContent: "" };
    public readonly nodeInspectorDismissBtn = { textContent: "" };
    public readonly nodeNameInput = { value: "" };
    public readonly nodeTextInput = { value: "", style: { textAlign: "center" } };
    public readonly renderNameCheckCalls: unknown[] = [];
    public readonly renderClassPickerCalls: unknown[] = [];

    private constructor() {}

    public static getInstance(): FakeSubgraphInspectorDom {
        if (FakeSubgraphInspectorDom.instance === undefined) {
            FakeSubgraphInspectorDom.instance = new FakeSubgraphInspectorDom();
        }
        return FakeSubgraphInspectorDom.instance;
    }
}

function createFakeDomModule() {
    return { ...FakeSubgraphInspectorDom.getInstance() };
}

function executeNothing() {}

function storeRenderClassPickerCall(subgraph: unknown) {
    return FakeSubgraphInspectorDom.getInstance().renderClassPickerCalls.push(subgraph);
}

function storeRenderNameCheckCall(check: unknown) {
    return FakeSubgraphInspectorDom.getInstance().renderNameCheckCalls.push(check);
}

function createFakeClassModule() {
    return { renderClassPicker: storeRenderClassPickerCall };
}

function createFakeNameCheckModule() {
    return { renderNameCheck: storeRenderNameCheckCall };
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
    expect([fakeDom.nodeInspector.hidden, fakeDom.nodeClassRow.hidden, fakeDom.nodeInspectorControls.hidden]).toEqual([false, false, false]);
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
