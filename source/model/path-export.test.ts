// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";
//
// const source = readFileSync(join(import.meta.dirname, "path-export.ts"), "utf8");
//
// test("test_path_export_lists_a_question_answer_once", () => {
//   assert.ok(source.includes("const isAlreadyListed = ids[ids.length - 1] === row.id;"));
// });

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { buildChosenPathSource, getChosenPathIds } from './path-export.ts';
import type { Edge } from './editor-types.ts';

const SOURCE = [
  'flowchart TD',
  '  B_START["Start"]',
  '  Q_ASK{{"Ask?"}}',
  '  Q_CHOICE_YES["Yes"]',
  '  B_END["End"]',
  '  B_START --> Q_ASK',
  '  Q_ASK --> Q_CHOICE_YES',
  '  Q_CHOICE_YES --> B_END',
].join('\n');

const EDGES: Edge[] = [['B_START', 'Q_ASK'], ['Q_ASK', 'Q_CHOICE_YES'], ['Q_CHOICE_YES', 'B_END']];
const PATH_IDS = ['B_START', 'Q_ASK', 'Q_CHOICE_YES', 'B_END'];

test('test_get_chosen_path_ids_walks_the_given_edges_and_graph', () => {
  const { graph } = parseEditorGraph(SOURCE);
  assert.deepEqual(getChosenPathIds(EDGES, graph, [], null), PATH_IDS);
});

test('test_build_chosen_path_source_lists_the_decisions_of_the_given_graph', () => {
  const { graph } = parseEditorGraph(SOURCE);
  const lines = buildChosenPathSource(PATH_IDS, graph).split('\n');
  assert.deepEqual(lines.slice(0, 2), ['%% Decisions made:', '%%   Ask? -> Yes']);
});
