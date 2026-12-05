import { afterEach, expect, mock, test } from "bun:test";
import type { Edge } from "./editor-types.ts";

const fakeState = {
    phoneFocusNodeId: null as string | null,
    phoneFocusUsesDecisionContext: false,
    phonePreviewChoiceId: null as string | null,
    phoneStartNodeId: null as string | null,
    functionsOnly: false,
};
mock.module("../app/state.ts", () => ({ state: fakeState, phonePath: [] }));
const { parseEditorGraph } = await import("./editor-graph-parse.ts");
const { buildRows } = await import("./phone-rows.ts");
const state = fakeState;

afterEach(() => {
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.phoneStartNodeId = null;
    state.functionsOnly = false;
});

function createDecisionGraph() {
    // One decision has two answers, and both lead to the end block.
    const { graph } = parseEditorGraph([
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_YES["Yes"]',
        '  Q_CHOICE_NO["No"]',
        '  B_END["End"]',
        "  B_START --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_YES",
        "  Q_ASK --> Q_CHOICE_NO",
        "  Q_CHOICE_YES --> B_END",
        "  Q_CHOICE_NO --> B_END",
    ].join("\n"));
    const edges: Edge[] = [["B_START", "Q_ASK"], ["Q_ASK", "Q_CHOICE_YES"], ["Q_ASK", "Q_CHOICE_NO"], ["Q_CHOICE_YES", "B_END"], ["Q_CHOICE_NO", "B_END"]];
    return { graph, edges };
}

test("test_focused_decision_shows_the_start_block_and_an_open_decision", () => {
    const { graph, edges } = createDecisionGraph();
    // The user clicked the decision in the main view, so the phone previews it open.
    state.phoneFocusNodeId = "Q_ASK";
    state.phoneFocusUsesDecisionContext = true;
    expect(buildRows(edges, graph)).toEqual([
        { status: "block", id: "B_START" },
        { status: "active", id: "Q_ASK" },
    ]);
});

test("test_preview_choice_shows_the_decision_open_and_the_end_block", () => {
    const { graph, edges } = createDecisionGraph();
    // The user hovers the answer "No", so the phone previews the walk after that answer.
    state.phonePreviewChoiceId = "Q_CHOICE_NO";
    expect(buildRows(edges, graph)).toEqual([
        { status: "active", id: "Q_ASK" },
        { status: "block", id: "B_END" },
    ]);
});

test("test_functions_only_ignores_the_preview_choice", () => {
    const { graph, edges } = createDecisionGraph();
    // With functions-only on, the preview choice does not change the rows: history rows are used.
    state.phonePreviewChoiceId = "Q_CHOICE_NO";
    state.functionsOnly = true;
    const rows = buildRows(edges, graph);
    expect(rows[0]).toEqual({ status: "block", id: "B_START" });
});
