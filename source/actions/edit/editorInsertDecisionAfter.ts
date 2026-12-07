// import type { EditorEdge, EditorGraph } from '../../model/editor-types.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildDecisionInsertedAfterSource } from '../../model/sourceEditInsertAfter.ts';
import { getNextEditorId } from '../../model/sourceEditIds.ts';
import { applyEditorSource, selectEditorNode } from './editorActions.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { setInspectorTextFocus } from '../../views/inspector/nodeInspectorFocus.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';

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
    const state = getState();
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
