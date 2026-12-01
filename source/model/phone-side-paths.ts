import type { Edge } from './editor-types.ts';
import type { Row } from './phone-render.ts';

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

// The parent that the main path goes through. A preview leaves some questions out, so it can be below mainParentId.
export function findMainPathParentId(nodeId: string, mainParentId: string | undefined, edges: Edge[]) {
    const parentIds = listParentIds(nodeId, edges);
    return parentIds.find((id) => id === mainParentId)
        ?? parentIds.find((id) => listAncestorIds(id, edges, nodeId).has(mainParentId!));
}

// The parents that start a side path: no ancestor in common with the main path, or with another parent when there is no main path.
export function listSideParentIds(nodeId: string, mainParentId: string | undefined, edges: Edge[]) {
    const parentIds = listParentIds(nodeId, edges);
    // const hasMainPath = parentIds.some((id) => id === mainParentId);
    // A preview leaves some questions out, so the main path can reach the node through a node below mainParentId.
    // const mainPathParentId = parentIds.find((id) => id === mainParentId)
    //     ?? parentIds.find((id) => listAncestorIds(id, edges, nodeId).has(mainParentId!));
    const mainPathParentId = findMainPathParentId(nodeId, mainParentId, edges);
    const hasMainPath = mainPathParentId !== undefined;
    return parentIds.filter((parentId) => {
        // if (parentId === mainParentId)
        if (parentId === mainPathParentId)
            return false;
        const ancestorIds = listAncestorIds(parentId, edges, nodeId);
        // const otherIds = hasMainPath ? [mainParentId!] : parentIds.filter((id) => id !== parentId);
        const otherIds = hasMainPath ? [mainPathParentId] : parentIds.filter((id) => id !== parentId);
        return otherIds.every((otherId) => {
            const otherAncestorIds = listAncestorIds(otherId, edges, nodeId);
            // The main path goes on into the node itself, so a parent that comes from the node shares it.
            if (hasMainPath)
                otherAncestorIds.add(nodeId);
            return ![...ancestorIds].some((id) => otherAncestorIds.has(id));
        });
    });
}

// The nodes of one side path, top first. It follows the first parent that is not on screen yet.
export function listSidePath(parentId: string, edges: Edge[], shownIds: Set<string>) {
    const sidePath: string[] = [];
    const seenIds = new Set(shownIds);
    let nodeId: string | undefined = parentId;
    while (nodeId !== undefined) {
        if (seenIds.has(nodeId))
            break;
        seenIds.add(nodeId);
        sidePath.unshift(nodeId);
        nodeId = listParentIds(nodeId, edges).find((id) => !seenIds.has(id));
    }
    return sidePath;
}
