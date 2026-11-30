// import { state } from '../../app/state.ts';
// import { getEditorGraph } from '../../model/editor-graph.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { setEditorActionPromise } from './editor-actions.ts';
// import { buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
import { buildSourceWithLinesReplaced, replaceOutgoing } from '../../model/source-edit.ts';
// import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
// import { refuseEditInPathView } from '../navigation/path-view.ts';
import type { EditorGraph } from '../../model/editor-types.ts';

export function buildSourceWithArrowAdded(graph: EditorGraph, fromId: string, toId: string) {
  const newLines = [`  ${fromId} --> ${toId}`];
  return buildSourceWithLinesReplaced(graph, new Set<number>(), newLines);
}

// A static block leads to one node, so a link from it replaces its arrow to another node.
export function findArrowReplacedByLink(graph: EditorGraph, fromId: string, toId: string) {
  // const isStaticBlock = graph.nodes.get(fromId)!.kind === 'block';
  // if (!isStaticBlock)
  // A choice leads to one node too. Only a decision leads to many.
  const isDecision = graph.nodes.get(fromId)!.kind === 'question';
  if (isDecision)
    return undefined;
  return graph.allEdges.find((edge) => edge.from === fromId && edge.to !== toId);
}

export function isAlreadyLinked(graph: EditorGraph, fromId: string, toId: string) {
  return graph.allEdges.some((edge) => edge.from === fromId && edge.to === toId);
}

export function buildSourceWithNodesLinked(graph: EditorGraph, fromId: string, toId: string) {
  if (findArrowReplacedByLink(graph, fromId, toId))
    return replaceOutgoing(fromId, toId, graph);
  return buildSourceWithArrowAdded(graph, fromId, toId);
}

// Shift-click linking is off: the Link button of the multiple-node inspector adds an arrow.
// export function connectNodesWithShiftClick(clickedId: string) {
//   // A view blocks both shift-clicks, also the first one that only selects.
//   if (refuseEditInPathView('connectNodes', null))
//     return;
//   const fromId = state.selectedEditorNodeId;
//   if (!fromId) {
//     selectEditorNode(clickedId);
//     return;
//   }
//   if (fromId === clickedId)
//     return;
//   // if (refuseEditInPathView('connectNodes', null))
//   //   return;
//   // state.connectFromNodeId = null;
//   const graph = getEditorGraph();
//   const newLines = [`  ${fromId} --> ${clickedId}`];
//   setEditorActionPromise(applyEditorSource(buildSourceWithLinesReplaced(graph, new Set<number>(), newLines)));
// }
