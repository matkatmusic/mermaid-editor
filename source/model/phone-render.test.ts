// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

// const source = readFileSync(join(import.meta.dirname, "phone-render.ts"), "utf8");

// test("test_phone_render_continues_at_an_answer_that_is_a_question", () => {
//   assert.ok(source.includes("cur = isAnswerAChoice ? choicesOf(answered, edges)[0] : answered;"));
//   assert.ok(source.includes("const nextNodeId = isChoiceAQuestion ? choiceId : choicesOf(choiceId, edges)[0];"));
// });

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { isPhoneAwaitingStartNode, isPhoneShowingHistory } from './phone-render.ts';
import type { PhoneViewState } from './phone-render.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

function assertPhoneAwaitsStartNodeWithSeveralStartNodesAndNoClick(): void {
    // Two start blocks lead to the same end block.
    const edges: Edge[] = [['B_START', 'B_END'], ['B_OTHER', 'B_END']];
    // With no answer and no clicked start node, the phone waits.
    // assert.equal(isPhoneAwaitingStartNode(edges, [], null), true);
    const { graph } = parseEditorGraph('flowchart TD');
    assert.equal(isPhoneAwaitingStartNode(edges, graph, [], null), true);
}

test('test_phone_awaits_a_start_node_with_several_start_nodes_and_no_click', assertPhoneAwaitsStartNodeWithSeveralStartNodesAndNoClick);

function assertPhoneDoesNotShowHistoryWithAFocusedDecision(): void {
    // A decision has the focus and uses its context.
    const view: PhoneViewState = { functionsOnly: false, phoneFocusUsesDecisionContext: true, phoneFocusNodeId: 'Q_ASK', phonePreviewChoiceId: null };
    // The phone shows that decision, not the history.
    assert.equal(isPhoneShowingHistory(view), false);
}

test('test_phone_does_not_show_history_with_a_focused_decision', assertPhoneDoesNotShowHistoryWithAFocusedDecision);
