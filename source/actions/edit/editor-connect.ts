// import { state } from '../../app/state.ts';
// import { getEditorGraph } from '../../model/editor-graph.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { setEditorActionPromise } from './editor-actions.ts';
// import { buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
import { buildSourceWithLinesReplaced, replaceOutgoing } from '../../model/source-edit.ts';
// import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
// import { refuseEditInPathView } from '../navigation/path-view.ts';
// import type { EditorGraph } from '../../model/editor-types.ts';
import type { EditorEdge, EditorGraph } from '../../model/editor-types.ts';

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

// The edit of a Detach or a Merge button: one arrow gets a new end.
export interface ArrowMove {
  arrow: EditorEdge;
  newEndId: string;
  tooltip: string;
}

function findThreeNodeRefusal(graph: EditorGraph, ids: string[], buttonName: string) {
  if (ids.length !== 3)
    return `${buttonName} needs exactly 3 selected nodes`;
  const hasChoice = ids.some((id) => graph.nodes.get(id)!.kind === 'choice');
  if (hasChoice)
    return `${buttonName} does not work with a choice`;
  return undefined;
}

function listArrowsAmong(graph: EditorGraph, ids: string[]) {
  return graph.allEdges.filter((edge) => ids.includes(edge.from) && ids.includes(edge.to));
}

// Returns the move of the Detach button, or the text that tells why the button is off.
export function findDetachMove(graph: EditorGraph, ids: string[]): ArrowMove | string {
  const refusal = findThreeNodeRefusal(graph, ids, 'Detach');
  if (refusal)
    return refusal;
  const noChain = 'Detach needs 3 nodes in one chain: A --> B --> C';
  const arrows = listArrowsAmong(graph, ids);
  if (arrows.length !== 2)
    return noChain;
  for (const [upper, lower] of [arrows, [arrows[1], arrows[0]]]) {
    if (upper.to !== lower.from)
      continue;
    const chainIds = new Set([upper.from, upper.to, lower.to]);
    if (chainIds.size === 3)
      return { arrow: upper, newEndId: lower.to, tooltip: `Detach: take ${upper.to} out of the chain ${upper.from} --> ${upper.to} --> ${lower.to}` };
  }
  return noChain;
}

// Returns the move of the Merge button, or the text that tells why the button is off. The ids are in selection order.
export function findMergeMove(graph: EditorGraph, ids: string[]): ArrowMove | string {
  const refusal = findThreeNodeRefusal(graph, ids, 'Merge');
  if (refusal)
    return refusal;
  const noCommonChild = 'Merge needs two of the 3 nodes to point to the third';
  const arrows = listArrowsAmong(graph, ids);
  if (arrows.length !== 2)
    return noCommonChild;
  const childId = arrows[0].to;
  if (arrows[1].to !== childId)
    return noCommonChild;
  const parentIds = ids.filter((id) => id !== childId);
  if (!parentIds.every((id) => arrows.some((arrow) => arrow.from === id)))
    return noCommonChild;
  const parentlessIds = parentIds.filter((id) => !graph.allEdges.some((edge) => edge.to === id));
  if (!parentlessIds.length)
    return `Merge needs a node without a parent: ${parentIds[0]} and ${parentIds[1]} both have one`;
  // With two parentless nodes, the node selected second goes into the middle.
  const middleId = parentlessIds[parentlessIds.length - 1];
  const arrow = arrows.find((each) => each.from !== middleId)!;
  return { arrow, newEndId: middleId, tooltip: `Merge: put ${middleId} between ${arrow.from} and ${childId}` };
}

function buildArrowLine(fromId: string, toId: string, label: string | undefined) {
  const arrowText = label ? `-- "${label}" -->` : '-->';
  return `  ${fromId} ${arrowText} ${toId}`;
}

// The arrow keeps its text and its place, so Merge after Detach gives the first text again.
export function buildSourceWithArrowMoved(graph: EditorGraph, move: ArrowMove) {
  const { arrow, newEndId } = move;
  const lines = graph.lines.slice();
  const lineArrows = graph.allEdges.filter((edge) => edge.lineIndex === arrow.lineIndex);
  if (lineArrows.length === 1)
    lines[arrow.lineIndex] = lines[arrow.lineIndex].replace(new RegExp(`${arrow.to}(?!.*\\w)`), newEndId);
  else
    lines[arrow.lineIndex] = lineArrows.map((edge) => buildArrowLine(edge.from, edge === arrow ? newEndId : edge.to, edge.label)).join('\n');
  return lines.join('\n');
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
