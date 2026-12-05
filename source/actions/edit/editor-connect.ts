// import { state } from '../../app/state.ts';
// import { getEditorGraph } from '../../model/editor-graph.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { setEditorActionPromise } from './editor-actions.ts';
// import { buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
import { buildSourceWithLinesReplaced } from '../../model/source-edit-lines-replaced.ts';
import { replaceOutgoing } from '../../model/source-edit-outgoing.ts';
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

// The edit of a Detach or a Merge button: one arrow gets a new end.
export interface ArrowMove {
    arrow: EditorEdge;
    newEndId: string;
    tooltip: string;
}

function findThreeNodeRefusal(graph: EditorGraph, ids: string[], buttonName: string) {
    if (ids.length !== 3)
        return `${buttonName} needs exactly 3 selected nodes`;
    for (const id of ids) {
        const isChoice = graph.nodes.get(id)!.kind === 'choice';
        if (isChoice)
            return `${buttonName} does not work with a choice`;
    }
    return undefined;
}

function listArrowsAmong(graph: EditorGraph, ids: string[]) {
    const arrowsAmong: EditorEdge[] = [];
    for (const edge of graph.allEdges) {
        const startsInIds = ids.includes(edge.from);
        const endsInIds = ids.includes(edge.to);
        const isAmongIds = startsInIds && endsInIds;
        if (isAmongIds)
            arrowsAmong.push(edge);
    }
    return arrowsAmong;
}

function buildDetachMoveOfChain(arrows: EditorEdge[]): ArrowMove | undefined {
    for (const [upper, lower] of [arrows, [arrows[1], arrows[0]]]) {
        if (upper.to !== lower.from)
            continue;
        const chainIds = new Set([upper.from, upper.to, lower.to]);
        if (chainIds.size === 3)
            return { arrow: upper, newEndId: lower.to, tooltip: `Detach: take ${upper.to} out of the chain ${upper.from} --> ${upper.to} --> ${lower.to}` };
    }
    return undefined;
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
    const detachMove = buildDetachMoveOfChain(arrows);
    if (detachMove)
        return detachMove;
    return noChain;
}

function findCommonChildId(arrows: EditorEdge[]) {
    if (arrows.length !== 2)
        return undefined;
    const childId = arrows[0].to;
    if (arrows[1].to !== childId)
        return undefined;
    return childId;
}

function listIdsExcept(ids: string[], excludedId: string) {
    const remainingIds: string[] = [];
    for (const id of ids) {
        if (id !== excludedId)
            remainingIds.push(id);
    }
    return remainingIds;
}

function isEveryNodeAnArrowStart(arrows: EditorEdge[], nodeIds: string[]) {
    for (const nodeId of nodeIds) {
        let hasArrowFromNode = false;
        for (const arrow of arrows) {
            if (arrow.from === nodeId)
                hasArrowFromNode = true;
        }
        if (!hasArrowFromNode)
            return false;
    }
    return true;
}

function listParentlessIds(graph: EditorGraph, nodeIds: string[]) {
    const parentlessIds: string[] = [];
    for (const nodeId of nodeIds) {
        let hasParent = false;
        for (const edge of graph.allEdges) {
            if (edge.to === nodeId)
                hasParent = true;
        }
        if (!hasParent)
            parentlessIds.push(nodeId);
    }
    return parentlessIds;
}

function buildMergeMoveOfParents(graph: EditorGraph, arrows: EditorEdge[], parentIds: string[], childId: string): ArrowMove | string {
    const parentlessIds = listParentlessIds(graph, parentIds);
    if (!parentlessIds.length)
        return `Merge needs a node without a parent: ${parentIds[0]} and ${parentIds[1]} both have one`;
    // With two parentless nodes, the node selected second goes into the middle.
    const middleId = parentlessIds[parentlessIds.length - 1];
    for (const arrow of arrows) {
        if (arrow.from !== middleId)
            return { arrow, newEndId: middleId, tooltip: `Merge: put ${middleId} between ${arrow.from} and ${childId}` };
    }
    throw new Error(`Merge found no arrow that does not start at ${middleId}`);
}

// Returns the Merge move or the refusal text. The ids are in selection order.
export function findMergeMove(graph: EditorGraph, ids: string[]): ArrowMove | string {
    const refusal = findThreeNodeRefusal(graph, ids, 'Merge');
    if (refusal)
        return refusal;
    const noCommonChild = 'Merge needs two of the 3 nodes to point to the third';
    const arrows = listArrowsAmong(graph, ids);
    const childId = findCommonChildId(arrows);
    if (!childId)
        return noCommonChild;
    const parentIds = listIdsExcept(ids, childId);
    const hasArrowFromEachParent = isEveryNodeAnArrowStart(arrows, parentIds);
    if (!hasArrowFromEachParent)
        return noCommonChild;
    return buildMergeMoveOfParents(graph, arrows, parentIds, childId);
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
