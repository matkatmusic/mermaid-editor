// import type { EditorEdge, EditorGraph } from '../../model/editor-types.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
// import { buildChoiceId, buildSourceWithLinesReplaced, findOutgoingDestination, getNextEditorId, replaceOutgoing } from '../../model/source-edit.ts';
// import { appendInlineDeclaration, buildChoiceId, buildSourceWithLinesReplaced, findOutgoingDestination, getNextEditorId, replaceOutgoing } from '../../model/source-edit.ts';
import { buildChoiceAddedSource, buildChoiceId, buildDecisionInsertedAfterSource, buildStaticAddedAfterSource, buildStaticInsertedAfterSource, getNextEditorId } from '../../model/source-edit.ts';
import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
import { state } from '../../app/state.ts';
import { setInspectorTextFocus } from '../../views/inspector/node-inspector-focus.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { getDeclarationSuffix } from '../../model/editor-parse.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
import { setEditorActionPromise } from './editor-actions.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
// import { moveNodeToViewportCenter } from '../navigation/decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';

// export async function createStaticAfter(sourceId: string, graph: EditorGraph) {
//   const staticId = getNextEditorId('B_NEW', graph);
//   const source = `${replaceOutgoing(sourceId, staticId, graph)}\n  ${staticId}["New static block"]`;
//   await applyEditorSource(source);
//   state.focusDestinationAfterTextId = staticId;
//   selectEditorNode(staticId);
//   setInspectorTextFocus();
// }
export async function createStaticAfter(sourceId: string, graph: EditorGraph) {
  const staticId = getNextEditorId('B_NEW', graph);
  await applyEditorSource(buildStaticAddedAfterSource(graph, sourceId));
  state.focusDestinationAfterTextId = staticId;
  selectEditorNode(staticId);
  setInspectorTextFocus();
}

// export async function insertStaticAfterNode(sourceId: string, graph: EditorGraph) {
//   const staticId = getNextEditorId('B_NEW', graph);
//   const oldDestination = findOutgoingDestination(sourceId, graph);
//   const newLines = [`  ${staticId}["New static block"]`];
//   if (oldDestination)
//     newLines.push(`  ${staticId} --> ${oldDestination}`);
//   const source = `${replaceOutgoing(sourceId, staticId, graph)}\n${newLines.join('\n')}`;
//   await applyEditorSource(source);
//   state.focusDestinationAfterTextId = staticId;
//   selectEditorNode(staticId);
//   moveNodeToViewportCenter(outputBox, diagramBox, staticId);
//   setInspectorTextFocus();
// }
export async function insertStaticAfterNode(sourceId: string, graph: EditorGraph) {
  const staticId = getNextEditorId('B_NEW', graph);
  await applyEditorSource(buildStaticInsertedAfterSource(graph, sourceId));
  state.focusDestinationAfterTextId = staticId;
  selectEditorNode(staticId);
  moveNodeToViewportCenter(outputBox, diagramBox, staticId);
  setInspectorTextFocus();
}

// export async function insertDecisionAfterNode(sourceId: string, graph: EditorGraph) {
//   const removedLineIndexes = new Set<number>();
//   const successors: EditorEdge[] = [];
//   // for (const edge of graph.edges) {
//   for (const edge of graph.allEdges) {
//     if (edge.from !== sourceId)
//       continue;
//     successors.push(edge);
//     removedLineIndexes.add(edge.lineIndex);
//   }
//   const decisionId = getNextEditorId('Q_NEW', graph);
//   const yesId = buildChoiceId(decisionId, 'Y');
//   const noId = buildChoiceId(decisionId, 'N');
//   // const newLines = [
//   //   `  ${decisionId}{{"New Decision"}}`,
//   //   `  ${yesId}["Yes"]`,
//   //   `  ${noId}["No"]`,
//   //   `  ${sourceId} --> ${decisionId}`,
//   //   `  ${decisionId} --> ${yesId}`,
//   //   `  ${decisionId} --> ${noId}`,
//   // ];
//   // A filtered route view keeps the old end point, so the new decision gets one choice there.
//   // const isViewOn = state.pathView !== null;
//   const isViewOn = isViewLimitingEdits(state.filteredRouteView);
//   const newLines = [`  ${decisionId}{{"New Decision"}}`, `  ${yesId}["Yes"]`];
//   if (!isViewOn)
//     newLines.push(`  ${noId}["No"]`);
//   newLines.push(`  ${sourceId} --> ${decisionId}`, `  ${decisionId} --> ${yesId}`);
//   if (!isViewOn)
//     newLines.push(`  ${decisionId} --> ${noId}`);
//   const restoredIds = new Set<string>();
//   for (const edge of successors) {
//     appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
//     newLines.push(`  ${yesId} --> ${edge.to}`);
//   }
//   // Replacing one edge segment removes the whole line; restore every other segment so only sourceId's tail changes.
//   // for (const edge of graph.edges) {
//   for (const edge of graph.allEdges) {
//     const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
//     const isFromSource = edge.from === sourceId;
//     const shouldKeep = isOnRemovedLine && !isFromSource;
//     if (!shouldKeep)
//       continue;
//     appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
//     appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
//     newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${edge.to}` : `  ${edge.from} --> ${edge.to}`);
//   }
//   await applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines));
//   selectEditorNode(decisionId);
//   moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
//   setInspectorTextFocus();
// }
export async function insertDecisionAfterNode(sourceId: string, graph: EditorGraph) {
  const decisionId = getNextEditorId('Q_NEW', graph);
  const isViewOn = isViewLimitingEdits(state.filteredRouteView);
  await applyEditorSource(buildDecisionInsertedAfterSource(graph, sourceId, isViewOn));
  selectEditorNode(decisionId);
  moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
  setInspectorTextFocus();
}

export async function createDecisionAfter(sourceId: string, graph: EditorGraph) {
  await insertDecisionAfterNode(sourceId, graph);
}

// async function appendChoiceToDecision(questionId: string, graph: EditorGraph) {
//   const removedLineIndexes = new Set<number>();
//   let suffix = 'NEW';
//   let n = 1;
//   while (graph.nodes.has(buildChoiceId(questionId, suffix)))
//     suffix = 'NEW' + (++n);
//   const cid = buildChoiceId(questionId, suffix);
//   const newLines = [`  ${cid}["New choice"]`, `  ${questionId} --> ${cid}`];
//   await applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines));
//   selectEditorNode(cid);
//   moveNodeToViewportCenter(outputBox, diagramBox, cid);
// }
async function appendChoiceToDecision(questionId: string, graph: EditorGraph) {
  let suffix = 'NEW';
  let n = 1;
  while (graph.nodes.has(buildChoiceId(questionId, suffix)))
    suffix = 'NEW' + (++n);
  const cid = buildChoiceId(questionId, suffix);
  await applyEditorSource(buildChoiceAddedSource(graph, questionId));
  selectEditorNode(cid);
  moveNodeToViewportCenter(outputBox, diagramBox, cid);
}

export function addChoiceOnDecision() {
  if (!state.selectedEditorNodeId)
    return;
  const graph = getEditorGraph();
  const questionId = state.selectedEditorNodeId;
  setEditorActionPromise(appendChoiceToDecision(questionId, graph));
}
