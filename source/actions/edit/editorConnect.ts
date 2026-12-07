// import { state } from '../../app/state.ts';
// import { getEditorGraph } from '../../model/editorGraph.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { setEditorActionPromise } from './editor-actions.ts';
// import { buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
import { buildSourceWithLinesReplaced } from '../../model/sourceEditLinesReplaced.ts';
import { replaceOutgoing } from '../../model/sourceEditOutgoing.ts';
// import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
// import { refuseEditInPathView } from '../navigation/path-view.ts';
// import type { EditorGraph } from '../../model/editor-types.ts';
import type { EditorEdge, EditorGraph } from '../../model/editor-types.ts';
import type { ArrowMove } from './editorDetachMerge.ts';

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
    for (const edge of graph.allEdges) {
        const startsAtFromNode = edge.from === fromId;
        const endsAtOtherNode = edge.to !== toId;
        const isReplacedArrow = startsAtFromNode && endsAtOtherNode;
        if (isReplacedArrow)
            return edge;
    }
    return undefined;
}

export function isAlreadyLinked(graph: EditorGraph, fromId: string, toId: string) {
    for (const edge of graph.allEdges) {
        const startsAtFromNode = edge.from === fromId;
        const endsAtToNode = edge.to === toId;
        const isLinkingArrow = startsAtFromNode && endsAtToNode;
        if (isLinkingArrow)
            return true;
    }
    return false;
}

export function buildSourceWithNodesLinked(graph: EditorGraph, fromId: string, toId: string) {
    const replacedArrow = findArrowReplacedByLink(graph, fromId, toId);
    if (replacedArrow)
        return replaceOutgoing(fromId, toId, graph);
    return buildSourceWithArrowAdded(graph, fromId, toId);
}

function buildArrowLine(fromId: string, toId: string, label: string | undefined) {
    const arrowText = label ? `-- "${label}" -->` : '-->';
    return `  ${fromId} ${arrowText} ${toId}`;
}

function buildArrowLines(lineArrows: EditorEdge[], movedArrow: EditorEdge, newEndId: string) {
    const arrowLines: string[] = [];
    for (const edge of lineArrows) {
        const endId = edge === movedArrow ? newEndId : edge.to;
        arrowLines.push(buildArrowLine(edge.from, endId, edge.label));
    }
    return arrowLines.join('\n');
}

// The arrow keeps its text and its place, so Merge after Detach gives the first text again.
export function buildSourceWithArrowMoved(graph: EditorGraph, move: ArrowMove) {
    const { arrow, newEndId } = move;
    const lines = graph.lines.slice();
    const lineArrows: EditorEdge[] = [];
    for (const edge of graph.allEdges) {
        if (edge.lineIndex === arrow.lineIndex)
            lineArrows.push(edge);
    }
    if (lineArrows.length === 1)
        lines[arrow.lineIndex] = lines[arrow.lineIndex].replace(new RegExp(`${arrow.to}(?!.*\\w)`), newEndId);
    else
        lines[arrow.lineIndex] = buildArrowLines(lineArrows, arrow, newEndId);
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
