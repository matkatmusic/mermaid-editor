// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { getDeclarationSuffix } from '../../model/editorParse.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { appendInlineDecl, buildChoiceId, buildSourceWithLinesReplaced, getNextEditorId } from '../../model/source-edit.ts';
// import { appendInlineDecl, appendInlineDeclaration, buildChoiceId, buildSourceWithLinesReplaced, getNextEditorId } from '../../model/source-edit.ts';
// import { buildDecisionInsertedBeforeSource, buildDecisionWithTwoChoicesInsertedBeforeSource, buildStaticInsertedBeforeSource, getNextEditorId } from '../../model/source-edit.ts';
import { buildDecisionInsertedBeforeSource, buildDecisionWithTwoChoicesInsertedBeforeSource, buildLeadingStaticAddedSource, buildStaticInsertedBeforeSource } from '../../model/sourceEditInsertBefore.ts';
import { getNextEditorId } from '../../model/sourceEditIds.ts';
// import { applyEditorSource } from './editor-actions.ts';
// import { applyEditorSource, setEditorActionPromise } from './editor-actions.ts';
import { applyEditorSource, selectEditorNode, setEditorActionPromise } from './editorActions.ts';
// import { appendInlineDeclaration } from './editor-insert-after.ts';
// import type { EditorEdge } from '../../model/editor-types.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
// import { moveNodeToViewportCenter } from '../navigation/decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

// export function insertStaticBefore() {
//   if (!state.selectedEditorNodeId)
//     return;
//   const graph = getEditorGraph();
//   const selected = state.selectedEditorNodeId;
//   const selectedNode = graph.nodes.get(selected)!;
//   const removedLineIndexes = new Set<number>();
//   const predecessors: EditorEdge[] = [];
//   // for (const edge of graph.edges) {
//   for (const edge of graph.allEdges) {
//     if (edge.to !== selected)
//       continue;
//     predecessors.push(edge);
//     removedLineIndexes.add(edge.lineIndex);
//   }
//   const staticId = getNextEditorId('B_NEW', graph);
//   const newLines: string[] = [`  ${staticId}["New static block"]`];
//   const restoredIds = new Set<string>();
//   const isSelectedOnRemovedLine = removedLineIndexes.has(selectedNode.lineIndex);
//   if (isSelectedOnRemovedLine)
//     newLines.push(`  ${selected}${getDeclarationSuffix(selectedNode)}`);
//   restoredIds.add(selected);
//   for (const edge of predecessors)
//     appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
//   for (const edge of predecessors)
//     newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${staticId}` : `  ${edge.from} --> ${staticId}`);
//   newLines.push(`  ${staticId} --> ${selected}`);
//   // Removing one segment drops the whole chained line, so recreate its other segments and their inline declarations.
//   // for (const edge of graph.edges) {
//   for (const edge of graph.allEdges) {
//     const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
//     const isIntoSelected = edge.to === selected;
//     const shouldKeep = isOnRemovedLine && !isIntoSelected;
//     if (!shouldKeep)
//       continue;
//     appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
//     appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
//     newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${edge.to}` : `  ${edge.from} --> ${edge.to}`);
//   }
//   setEditorActionPromise(applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines)));
// }
export function insertStaticBefore() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    setEditorActionPromise(applyEditorSource(buildStaticInsertedBeforeSource(graph, state.selectedEditorNodeId)));
}

// export function insertDecisionBefore() {
//   if (!state.selectedEditorNodeId)
//     return;
//   const graph = getEditorGraph();
//   const selected = state.selectedEditorNodeId;
//   const selectedNode = graph.nodes.get(selected)!;
//   const removedLineIndexes = new Set<number>();
//   const predecessors: EditorEdge[] = [];
//   // for (const edge of graph.edges) {
//   for (const edge of graph.allEdges) {
//     if (edge.to !== selected)
//       continue;
//     predecessors.push(edge);
//     removedLineIndexes.add(edge.lineIndex);
//   }
//   const decisionId = getNextEditorId('Q_NEW', graph);
//   const newChoiceId = buildChoiceId(decisionId, 'NEW');
//   const newLines: string[] = [
//     `  ${decisionId}{{"New Decision"}}`,
//     `  ${newChoiceId}["New choice"]`,
//     `  ${decisionId} --> ${newChoiceId}`,
//   ];
//   const isSelectedOnRemovedLine = removedLineIndexes.has(selectedNode.lineIndex);
//   if (isSelectedOnRemovedLine)
//     newLines.push(`  ${selected}${getDeclarationSuffix(selectedNode)}`);
//   for (const edge of predecessors)
//     appendInlineDecl(edge, edge.from, graph, newLines);
//   for (const edge of predecessors)
//     newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${decisionId}` : `  ${edge.from} --> ${decisionId}`);
//   newLines.push(`  ${newChoiceId} --> ${selected}`);
//   const appliedSource = applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines));
//   setEditorActionPromise(appliedSource.then(() => moveNodeToViewportCenter(outputBox, diagramBox, decisionId)));
// }
export function insertDecisionBefore() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const decisionId = getNextEditorId('Q_NEW', graph);
    const appliedSource = applyEditorSource(buildDecisionInsertedBeforeSource(graph, state.selectedEditorNodeId));
    function moveDecisionToViewportCenter() {
        moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
    }
    // setEditorActionPromise(appliedSource.then(() => moveNodeToViewportCenter(outputBox, diagramBox, decisionId)));
    setEditorActionPromise(appliedSource.then(moveDecisionToViewportCenter));
}

export function addLeadingStaticBlock() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const staticId = getNextEditorId('B_NEW', graph);
    const appliedSource = applyEditorSource(buildLeadingStaticAddedSource(graph, state.selectedEditorNodeId));
    // setEditorActionPromise(appliedSource.then(() => selectEditorNode(staticId)));
    function selectStaticAndMoveToViewportCenter() {
        selectEditorNode(staticId);
        moveNodeToViewportCenter(outputBox, diagramBox, staticId);
    }
    // setEditorActionPromise(appliedSource.then(() => {
    //     selectEditorNode(staticId);
    //     moveNodeToViewportCenter(outputBox, diagramBox, staticId);
    // }));
    setEditorActionPromise(appliedSource.then(selectStaticAndMoveToViewportCenter));
}

export function insertDecisionWithTwoChoicesBefore() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const decisionId = getNextEditorId('Q_NEW', graph);
    const appliedSource = applyEditorSource(buildDecisionWithTwoChoicesInsertedBeforeSource(graph, state.selectedEditorNodeId));
    function moveDecisionToViewportCenter() {
        moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
    }
    // setEditorActionPromise(appliedSource.then(() => moveNodeToViewportCenter(outputBox, diagramBox, decisionId)));
    setEditorActionPromise(appliedSource.then(moveDecisionToViewportCenter));
}
