import { expect, mock, test } from "bun:test";

function getSourceText() {
    return "flowchart TD\n    A[Alpha]\n    subgraph S1\n    B[Beta]\n    end";
}

function createFakeCodeBox(calls: string[]) {
    return {
        value: getSourceText(),
        focus: () => calls.push("focus"),
        blur: () => calls.push("blur"),
        setSelectionRange: (start: number, end: number) => calls.push(`select ${start}-${end}`),
        setScrollToLine: (lineIndex: number) => calls.push(`scroll ${lineIndex}`),
        markSelectedLine: (lineIndex: number) => calls.push(`mark ${lineIndex}`),
    };
}

function createFakeDomModuleFactory(calls: string[], drawerClosed: boolean) {
    const codeBox = createFakeCodeBox(calls);
    const drawer = { classList: { contains: () => drawerClosed } };
    const drawerToggle = { click: () => calls.push("toggle") };
    return function createFakeDomModule() {
        return { codeBox, drawer, drawerToggle };
    };
}

function createFakeStateModuleFactory(options: { selectedNodeId?: string; selectedSubgraphId?: string }) {
    return function createFakeStateModule() {
        return { state: { selectedEditorNodeId: options.selectedNodeId ?? null, selectedSubgraphId: options.selectedSubgraphId ?? null } };
    };
}

async function loadSourceLinesWithFakeDom(options: { drawerClosed: boolean; selectedNodeId?: string; selectedSubgraphId?: string }) {
    const calls: string[] = [];
    mock.module("../../app/dom.ts", createFakeDomModuleFactory(calls, options.drawerClosed));
    mock.module("../../app/state.ts", createFakeStateModuleFactory(options));
    const sourceLines = await import("./sourceLines.ts");
    return { sourceLines, calls };
}

async function assertSelectNodeSourceLineSelectsTheNodeLineAndScrollsWhenDrawerIsOpen() {
    // Scenario: node "B" is on line 3 and the drawer is open.
    // load the module with a stand-in editor and an open drawer.
    const { sourceLines, calls } = await loadSourceLinesWithFakeDom({ drawerClosed: false });
    // select the source line of node "B".
    sourceLines.selectNodeSourceLine("B");
    // the editor scrolls to line 3, selects that line, and loses focus.
    const lineStart = getSourceText().indexOf("    B[Beta]");
    expect(calls).toEqual(["scroll 3", "focus", `select ${lineStart}-${lineStart + "    B[Beta]".length}`, "blur"]);
}

async function assertSelectNodeSourceLineDoesNotScrollWhenDrawerIsClosed() {
    // Scenario: node "A" is on line 1 and the drawer is closed.
    // load the module with a stand-in editor and a closed drawer.
    const { sourceLines, calls } = await loadSourceLinesWithFakeDom({ drawerClosed: true });
    // select the source line of node "A".
    sourceLines.selectNodeSourceLine("A");
    // the editor selects the line without scrolling.
    const lineStart = getSourceText().indexOf("    A[Alpha]");
    expect(calls).toEqual(["focus", `select ${lineStart}-${lineStart + "    A[Alpha]".length}`, "blur"]);
}

async function assertSelectNodeSourceLineSelectsTheSubgraphLine() {
    // Scenario: "S1" is a subgraph, not a node.  load the module with a stand-in editor and a closed drawer.
    const { sourceLines, calls } = await loadSourceLinesWithFakeDom({ drawerClosed: true });
    // select the source line of subgraph "S1".
    sourceLines.selectNodeSourceLine("S1");
    // the editor selects the "subgraph S1" line.
    const lineStart = getSourceText().indexOf("    subgraph S1");
    expect(calls).toEqual(["focus", `select ${lineStart}-${lineStart + "    subgraph S1".length}`, "blur"]);
}

async function assertRenderSourceLinesMarksTheSelectedNodeLine() {
    // Scenario: node "B" is selected.  load the module with a stand-in editor and node "B" selected.
    const { sourceLines, calls } = await loadSourceLinesWithFakeDom({ drawerClosed: true, selectedNodeId: "B" });
    // render the source lines.
    sourceLines.renderSourceLines();
    // line 3 is marked.
    expect(calls).toEqual(["mark 3"]);
}

async function assertRenderSourceLinesMarksTheSelectedSubgraphLine() {
    // Scenario: subgraph "S1" is selected.  load the module with a stand-in editor and subgraph "S1" selected.
    const { sourceLines, calls } = await loadSourceLinesWithFakeDom({ drawerClosed: true, selectedSubgraphId: "S1" });
    // render the source lines.
    sourceLines.renderSourceLines();
    // line 2 is marked.
    expect(calls).toEqual(["mark 2"]);
}

async function assertSelectMatchInSourceEditorOpensDrawerSelectsMatchAndScrolls() {
    // Scenario: a search match covers "Beta" on line 3 and the drawer is closed.
    // load the module with a stand-in editor and a closed drawer.
    const { sourceLines, calls } = await loadSourceLinesWithFakeDom({ drawerClosed: true });
    // show the match.
    const start = getSourceText().indexOf("Beta");
    sourceLines.selectMatchInSourceEditor({ start, end: start + 4 } as never);
    // the drawer opens, the editor selects the match, and scrolls to line 3.
    expect(calls).toEqual(["toggle", `select ${start}-${start + 4}`, "scroll 3"]);
}

test("test_selectNodeSourceLine_selects_the_node_line_and_scrolls_when_the_drawer_is_open", assertSelectNodeSourceLineSelectsTheNodeLineAndScrollsWhenDrawerIsOpen);
test("test_selectNodeSourceLine_does_not_scroll_when_the_drawer_is_closed", assertSelectNodeSourceLineDoesNotScrollWhenDrawerIsClosed);
test("test_selectNodeSourceLine_selects_the_subgraph_line", assertSelectNodeSourceLineSelectsTheSubgraphLine);
test("test_renderSourceLines_marks_the_selected_node_line", assertRenderSourceLinesMarksTheSelectedNodeLine);
test("test_renderSourceLines_marks_the_selected_subgraph_line", assertRenderSourceLinesMarksTheSelectedSubgraphLine);
test("test_selectMatchInSourceEditor_opens_the_drawer_selects_the_match_and_scrolls", assertSelectMatchInSourceEditorOpensDrawerSelectsMatchAndScrolls);
