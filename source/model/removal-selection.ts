import type { EditorGraph } from './editor-types.ts';

export interface Removal {
    graphBefore: EditorGraph;
    graphAfter: EditorGraph;
    // The block that the user removed last; Remove choices keeps this block.
    anchorId: string;
    phoneWalkIds: string[];
    isDrawn: (id: string) => boolean;
    // The choice whose path Remove question keeps.
    keptChildId?: string;
}

function listChildIds(id: string, graph: EditorGraph): string[] {
    return graph.edges.filter((edge) => edge.from === id).map((edge) => edge.to);
}

// The block before this block on the phone path; else the first parent in the diagram text.
function findParentId(id: string, removal: Removal): string | undefined {
    const parentIds = removal.graphBefore.edges.filter((edge) => edge.to === id && edge.from !== id).map((edge) => edge.from);
    const walkIndex = removal.phoneWalkIds.indexOf(id);
    if (walkIndex > 0) {
        // With no arrows the phone path lists unconnected blocks, so check for the arrow.
        if (parentIds.includes(removal.phoneWalkIds[walkIndex - 1]!))
            return removal.phoneWalkIds[walkIndex - 1];
    }
    return parentIds[0];
}

// The nearest block after the removed block that stays and is drawn.
function findChildToSelect(removal: Removal): string | null {
    const queue = removal.keptChildId ? [removal.keptChildId] : listChildIds(removal.anchorId, removal.graphBefore);
    const visited = new Set([removal.anchorId]);
    for (const id of queue) {
        if (visited.has(id))
            continue;
        visited.add(id);
        if (removal.graphAfter.nodes.has(id)) {
            if (removal.isDrawn(id))
                return id;
        }
        queue.push(...listChildIds(id, removal.graphBefore));
    }
    return null;
}

export function findBlockToSelectAfterRemoval(removal: Removal): string | null {
    if (removal.graphAfter.nodes.has(removal.anchorId))
        return removal.anchorId;
    const visited = new Set([removal.anchorId]);
    let hasHiddenParent = false;
    let parentId = findParentId(removal.anchorId, removal);
    while (parentId !== undefined) {
        if (visited.has(parentId))
            break;
        visited.add(parentId);
        if (removal.graphAfter.nodes.has(parentId)) {
            if (removal.isDrawn(parentId))
                return parentId;
            hasHiddenParent = true;
        }
        parentId = findParentId(parentId, removal);
    }
    if (hasHiddenParent)
        return null;
    return findChildToSelect(removal);
}
