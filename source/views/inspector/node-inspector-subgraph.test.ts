import { expect, mock, test } from "bun:test";

const fakeRow = () => ({ hidden: true });
const fakeNodeInspector = fakeRow();
const fakeNodeKindRow = fakeRow();
const fakeNodeNotesRow = fakeRow();
const fakeNodeClassRow = fakeRow();
const fakeNodeLevelRow = fakeRow();
const fakeDestinationRow = fakeRow();
const fakeNodeInspectorActions = fakeRow();
const fakeNodeInspectorRemovalPreview = fakeRow();
const fakeNodeInspectorControls = fakeRow();
const fakeNodeInspectorTitle = { textContent: "" };
const fakeNodeInspectorDismissBtn = { textContent: "" };
const fakeNodeNameInput = { value: "" };
const fakeNodeTextInput = { value: "", style: { textAlign: "center" } };
const renderNameCheckCalls: unknown[] = [];
const renderClassPickerCalls: unknown[] = [];

async function loadSubgraphInspectorWithFakeDom() {
    mock.module("../../app/dom.ts", () => ({
        destinationRow: fakeDestinationRow,
        nodeClassRow: fakeNodeClassRow,
        nodeInspector: fakeNodeInspector,
        nodeInspectorActions: fakeNodeInspectorActions,
        nodeInspectorControls: fakeNodeInspectorControls,
        nodeInspectorDismissBtn: fakeNodeInspectorDismissBtn,
        nodeInspectorRemovalPreview: fakeNodeInspectorRemovalPreview,
        nodeInspectorTitle: fakeNodeInspectorTitle,
        nodeKindRow: fakeNodeKindRow,
        nodeLevelRow: fakeNodeLevelRow,
        nodeNameInput: fakeNodeNameInput,
        nodeNotesRow: fakeNodeNotesRow,
        nodeTextInput: fakeNodeTextInput,
    }));
    mock.module("./node-inspector-class.ts", () => ({ renderClassPicker: (subgraph: unknown) => renderClassPickerCalls.push(subgraph) }));
    mock.module("./node-inspector-name-check.ts", () => ({ renderNameCheck: (check: unknown) => renderNameCheckCalls.push(check) }));
    mock.module("./node-inspector-focus.ts", () => ({ updateNodeInspectorPosition: () => {} }));
    mock.module("./inspector-resize.ts", () => ({ applyInspectorExtraHeight: () => {} }));
    return await import("./node-inspector-subgraph.ts");
}

async function assertRenderSubgraphInspectorShowsOnlyTheSubgraphRows() {
    // Scenario: rendering a subgraph shows the inspector, the class row, and the controls, and hides the other rows.
    const subgraphInspector = await loadSubgraphInspectorWithFakeDom();
    const subgraph = { id: "SG_ONE", label: "Title", lineIndex: 0 };
    // render the subgraph with a graph that holds it.
    subgraphInspector.renderSubgraphInspector(subgraph, { lines: ["subgraph SG_ONE [Title]", "end"], nodes: new Map() } as never);
    // the inspector, class row, and controls are visible.
    expect(fakeNodeInspector.hidden).toBe(false);
    expect(fakeNodeClassRow.hidden).toBe(false);
    expect(fakeNodeInspectorControls.hidden).toBe(false);
    // the kind, notes, level, destination, actions, and removal rows are hidden.
    expect(fakeNodeKindRow.hidden).toBe(true);
    expect(fakeNodeNotesRow.hidden).toBe(true);
    expect(fakeNodeLevelRow.hidden).toBe(true);
    expect(fakeDestinationRow.hidden).toBe(true);
    expect(fakeNodeInspectorActions.hidden).toBe(true);
    expect(fakeNodeInspectorRemovalPreview.hidden).toBe(true);
    // the class picker renders for this subgraph.
    expect(renderClassPickerCalls).toContain(subgraph);
}

async function assertRenderSubgraphInspectorFillsTheFields() {
    // Scenario: rendering a subgraph fills the title, button, name input, and text input.
    const subgraphInspector = await loadSubgraphInspectorWithFakeDom();
    // render a subgraph with the id SG_ONE and the title Title.
    subgraphInspector.renderSubgraphInspector({ id: "SG_ONE", label: "Title", lineIndex: 0 }, { lines: ["subgraph SG_ONE [Title]", "end"], nodes: new Map() } as never);
    // the title and button texts are set.
    expect(fakeNodeInspectorTitle.textContent).toBe("Subgraph");
    expect(fakeNodeInspectorDismissBtn.textContent).toBe("Close");
    // the name input holds the id without its prefix.
    expect(fakeNodeNameInput.value).toBe("ONE");
    // the text input holds the title with no text alignment.
    expect(fakeNodeTextInput.value).toBe("Title");
    expect(fakeNodeTextInput.style.textAlign).toBe("");
    // the name check ran.
    expect(renderNameCheckCalls.length).toBeGreaterThan(0);
}

test("test_renderSubgraphInspector_showsOnlyTheSubgraphRows", assertRenderSubgraphInspectorShowsOnlyTheSubgraphRows);
test("test_renderSubgraphInspector_fillsTheFields", assertRenderSubgraphInspectorFillsTheFields);
