import type { Edge } from './editor-types.ts';
import type { Row } from './phone-history-rows.ts';

// Every node with an arrow into nodeId, in the order the edges list them.
export function listParentIds(nodeId: string, edges: Edge[]) {
    const parentIds = new Set<string>();
    for (const [from, to] of edges) {
        if (to === nodeId)
            parentIds.add(from);
    }
    return [...parentIds];
}

// Every node the phone rows show, with each choice button.
export function listShownIds(rows: Row[]) {
    const shownIds = new Set<string>();
    for (const row of rows) {
        shownIds.add(row.id);
        if (row.status !== 'past')
            continue;
        shownIds.add(row.chosenChoiceId);
        for (const choiceId of row.declinedChoiceIds)
            shownIds.add(choiceId);
    }
    return shownIds;
}

// The node the phone walk came from, when it walks from previousRow to nodeId.
export function findMainParentId(previousRow: Row | undefined, nodeId: string) {
    if (!previousRow)
        return undefined;
    if (previousRow.status !== 'past')
        return previousRow.id;
    if (previousRow.chosenChoiceId === nodeId)
        return previousRow.id;
    return previousRow.chosenChoiceId;
}

// The node and every node above it. The search does not go up past stopId.
function listAncestorIds(nodeId: string, edges: Edge[], stopId: string) {
    const ancestorIds = new Set([nodeId]);
    // A Set gives the ids added during the loop too.
    for (const id of ancestorIds) {
        if (id === stopId)
            continue;
        for (const parentId of listParentIds(id, edges))
            ancestorIds.add(parentId);
    }
    return ancestorIds;
}

// The parent that the main path goes through. A preview can put it below mainParentId.
export function findMainPathParentId(nodeId: string, mainParentId: string | undefined, edges: Edge[]) {
    const parentIds = listParentIds(nodeId, edges);
    for (const parentId of parentIds) {
        const isMainParent = parentId === mainParentId;
        if (isMainParent)
            return parentId;
    }
    for (const parentId of parentIds) {
        const ancestorIds = listAncestorIds(parentId, edges, nodeId);
        const reachesMainParent = ancestorIds.has(mainParentId!);
        if (reachesMainParent)
            return parentId;
    }
    return undefined;
}

function containsSharedAncestor(ancestorIds: Set<string>, otherId: string, nodeId: string, hasMainPath: boolean, edges: Edge[]) {
    const otherAncestorIds = listAncestorIds(otherId, edges, nodeId);
    // The main path goes on into the node itself, so a parent that comes from the node shares it.
    if (hasMainPath)
        otherAncestorIds.add(nodeId);
    for (const id of ancestorIds) {
        const isShared = otherAncestorIds.has(id);
        if (isShared)
            return true;
    }
    return false;
}

function listComparedParentIds(parentId: string, parentIds: string[], mainPathParentId: string | undefined) {
    if (mainPathParentId !== undefined)
        return [mainPathParentId];
    const otherParentIds: string[] = [];
    for (const id of parentIds) {
        if (id !== parentId)
            otherParentIds.push(id);
    }
    return otherParentIds;
}

function isSideParentId(parentId: string, parentIds: string[], mainPathParentId: string | undefined, nodeId: string, edges: Edge[]) {
    if (parentId === mainPathParentId)
        return false;
    const hasMainPath = mainPathParentId !== undefined;
    const ancestorIds = listAncestorIds(parentId, edges, nodeId);
    const otherIds = listComparedParentIds(parentId, parentIds, mainPathParentId);
    for (const otherId of otherIds) {
        const overlaps = containsSharedAncestor(ancestorIds, otherId, nodeId, hasMainPath, edges);
        if (overlaps)
            return false;
    }
    return true;
}

// The parents that start a side path: no ancestor in common with the main path, or with another parent when there is no main path.
export function listSideParentIds(nodeId: string, mainParentId: string | undefined, edges: Edge[]) {
    const parentIds = listParentIds(nodeId, edges);
    const mainPathParentId = findMainPathParentId(nodeId, mainParentId, edges);
    const sideParentIds: string[] = [];
    for (const parentId of parentIds) {
        const isSideParent = isSideParentId(parentId, parentIds, mainPathParentId, nodeId, edges);
        if (isSideParent)
            sideParentIds.push(parentId);
    }
    return sideParentIds;
}

function findFirstUnseenParentId(nodeId: string, edges: Edge[], seenIds: Set<string>) {
    const parentIds = listParentIds(nodeId, edges);
    for (const parentId of parentIds) {
        const isSeen = seenIds.has(parentId);
        if (!isSeen)
            return parentId;
    }
    return undefined;
}

// The nodes of one side path, top first. It follows the first parent that is not on screen yet.
export function listSidePath(parentId: string, edges: Edge[], shownIds: Set<string>) {
    const sidePath: string[] = [];
    const seenIds = new Set(shownIds);
    let nodeId: string | undefined = parentId;
    while (nodeId !== undefined) {
        const isSeen = seenIds.has(nodeId);
        if (isSeen)
            break;
        seenIds.add(nodeId);
        sidePath.unshift(nodeId);
        nodeId = findFirstUnseenParentId(nodeId, edges, seenIds);
    }
    return sidePath;
}
