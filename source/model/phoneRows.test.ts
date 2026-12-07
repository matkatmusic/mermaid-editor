import { afterEach, expect, mock, test } from "bun:test";
import type { Edge } from "./editorTypes.ts";

function createFakeStateModule() {
    // return {
    //     state: {
    const state = {
        phoneFocusNodeId: null as string | null,
        phoneFocusUsesDecisionContext: false,
        phonePreviewChoiceId: null as string | null,
        phoneStartNodeId: null as string | null,
        functionsOnly: false,
    };
    //     },
    //     phonePath: [],
    // };
    const phonePath: string[] = [];
    function getState() {
        return state;
    }
    function getPhonePath() {
        return phonePath;
    }
    return { getState, getPhonePath };
}

async function loadModulesAfterStateMock() {
    // const { state } = await import("../app/state.ts");
    const { getState } = await import("../app/state.ts");
    const state = getState();
    const { parseEditorGraph } = await import("./editorGraphParse.ts");
    const { buildRows } = await import("./phoneRows.ts");
    return { state, parseEditorGraph, buildRows };
}

async function resetFakeState() {
    // const { state } = await import("../app/state.ts");
    const { getState } = await import("../app/state.ts");
    const state = getState();
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.phoneStartNodeId = null;
    state.functionsOnly = false;
}

function getDecisionGraphSource() {
    // One decision has two answers, and both lead to the end block.
    return [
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
    ].join("\n");
}

async function createDecisionGraph() {
    const { state, parseEditorGraph, buildRows } = await loadModulesAfterStateMock();
    const { graph } = parseEditorGraph(getDecisionGraphSource());
    const edges: Edge[] = [["B_START", "Q_ASK"], ["Q_ASK", "Q_CHOICE_YES"], ["Q_ASK", "Q_CHOICE_NO"], ["Q_CHOICE_YES", "B_END"], ["Q_CHOICE_NO", "B_END"]];
    return { state, buildRows, graph, edges };
}

async function assertFocusedDecisionShowsTheStartBlockAndAnOpenDecision() {
    const { state, buildRows, graph, edges } = await createDecisionGraph();
    // The user clicked the decision in the main view, so the phone previews it open.
    state.phoneFocusNodeId = "Q_ASK";
    state.phoneFocusUsesDecisionContext = true;
    expect(buildRows(edges, graph)).toEqual([
        { status: "block", id: "B_START" },
        { status: "active", id: "Q_ASK" },
    ]);
}

async function assertPreviewChoiceShowsTheDecisionOpenAndTheEndBlock() {
    const { state, buildRows, graph, edges } = await createDecisionGraph();
    // The user hovers the answer "No", so the phone previews the walk after that answer.
    state.phonePreviewChoiceId = "Q_CHOICE_NO";
    expect(buildRows(edges, graph)).toEqual([
        { status: "active", id: "Q_ASK" },
        { status: "block", id: "B_END" },
    ]);
}

async function assertFunctionsOnlyIgnoresThePreviewChoice() {
    const { state, buildRows, graph, edges } = await createDecisionGraph();
    // With functions-only on, the preview choice does not change the rows: history rows are used.
    state.phonePreviewChoiceId = "Q_CHOICE_NO";
    state.functionsOnly = true;
    const rows = buildRows(edges, graph);
    expect(rows[0]).toEqual({ status: "block", id: "B_START" });
}

function main() {
    mock.module("../app/state.ts", createFakeStateModule);
    afterEach(resetFakeState);
    test("test_focused_decision_shows_the_start_block_and_an_open_decision", assertFocusedDecisionShowsTheStartBlockAndAnOpenDecision);
    test("test_preview_choice_shows_the_decision_open_and_the_end_block", assertPreviewChoiceShowsTheDecisionOpenAndTheEndBlock);
    test("test_functions_only_ignores_the_preview_choice", assertFunctionsOnlyIgnoresThePreviewChoice);
}

if (import.meta.main) {
    main();
}
