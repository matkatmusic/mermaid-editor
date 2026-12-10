import type { EditorEdge, EditorGraph } from '../../model/editorTypes.ts';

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

// 'Split Off' is off: 'Convert to Leading Block' replaces it.
// function buildDetachMoveOfChain(arrows: EditorEdge[]): ArrowMove | undefined {
//     for (const [upper, lower] of [arrows, [arrows[1], arrows[0]]]) {
//         if (upper.to !== lower.from)
//             continue;
//         const chainIds = new Set([upper.from, upper.to, lower.to]);
//         if (chainIds.size === 3)
//             return { arrow: upper, newEndId: lower.to, tooltip: `Detach: take ${upper.to} out of the chain ${upper.from} --> ${upper.to} --> ${lower.to}` };
//     }
//     return undefined;
// }
//
// // Returns the move of the Detach button, or the text that tells why the button is off.
// export function findDetachMove(graph: EditorGraph, ids: string[]): ArrowMove | string {
//     const refusal = findThreeNodeRefusal(graph, ids, 'Detach');
//     if (refusal)
//         return refusal;
//     const noChain = 'Detach needs 3 nodes in one chain: A --> B --> C';
//     const arrows = listArrowsAmong(graph, ids);
//     if (arrows.length !== 2)
//         return noChain;
//     const detachMove = buildDetachMoveOfChain(arrows);
//     if (detachMove)
//         return detachMove;
//     return noChain;
// }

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
