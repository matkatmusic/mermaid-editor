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

interface ParentSearch {
    selectedId: string | null;
    hasHiddenParent: boolean;
}

function listChildIds(id: string, graph: EditorGraph): string[] {
    const childIds: string[] = [];
    for (const edge of graph.edges) {
        const isEdgeFromId = edge.from === id;
        if (isEdgeFromId)
            childIds.push(edge.to);
    }
    return childIds;
}

function listParentIds(id: string, graph: EditorGraph): string[] {
    const parentIds: string[] = [];
    for (const edge of graph.edges) {
        const isEdgeToId = edge.to === id;
        const isEdgeFromOtherBlock = edge.from !== id;
        const isParentEdge = isEdgeToId && isEdgeFromOtherBlock;
        if (isParentEdge)
            parentIds.push(edge.from);
    }
    return parentIds;
}

// The block before this block on the phone path; else the first parent in the diagram text.
function findParentId(id: string, removal: Removal): string | undefined {
    const parentIds = listParentIds(id, removal.graphBefore);
    const walkIndex = removal.phoneWalkIds.indexOf(id);
    if (walkIndex > 0) {
        // With no arrows the phone path lists unconnected blocks, so check for the arrow.
        const previousWalkId = removal.phoneWalkIds[walkIndex - 1]!;
        const hasArrowFromPreviousWalkId = parentIds.includes(previousWalkId);
        if (hasArrowFromPreviousWalkId)
            return previousWalkId;
    }
    return parentIds[0];
}

function isBlockKeptAndDrawn(id: string, removal: Removal): boolean {
    const isKept = removal.graphAfter.nodes.has(id);
    if (!isKept)
        return false;
    return removal.isDrawn(id);
}

// The nearest block after the removed block that stays and is drawn.
function findChildToSelect(removal: Removal): string | null {
    const queue = removal.keptChildId ? [removal.keptChildId] : listChildIds(removal.anchorId, removal.graphBefore);
    const visited = new Set([removal.anchorId]);
    for (const id of queue) {
        const hasVisitedId = visited.has(id);
        if (hasVisitedId)
            continue;
        visited.add(id);
        const isIdKeptAndDrawn = isBlockKeptAndDrawn(id, removal);
        if (isIdKeptAndDrawn)
            return id;
        queue.push(...listChildIds(id, removal.graphBefore));
    }
    return null;
}

function listAncestorIds(removal: Removal): string[] {
    const visited = new Set([removal.anchorId]);
    const ancestorIds: string[] = [];
    let parentId = findParentId(removal.anchorId, removal);
    while (parentId !== undefined) {
        const hasVisitedParent = visited.has(parentId);
        if (hasVisitedParent)
            break;
        visited.add(parentId);
        ancestorIds.push(parentId);
        parentId = findParentId(parentId, removal);
    }
    return ancestorIds;
}

function searchAncestorsForDrawnBlock(removal: Removal): ParentSearch {
    const ancestorIds = listAncestorIds(removal);
    let hasHiddenParent = false;
    for (const ancestorId of ancestorIds) {
        const isAncestorKept = removal.graphAfter.nodes.has(ancestorId);
        if (isAncestorKept) {
            const isAncestorDrawn = removal.isDrawn(ancestorId);
            if (isAncestorDrawn)
                return { selectedId: ancestorId, hasHiddenParent };
            hasHiddenParent = true;
        }
    }
    return { selectedId: null, hasHiddenParent };
}

export function findBlockToSelectAfterRemoval(removal: Removal): string | null {
    const isAnchorKept = removal.graphAfter.nodes.has(removal.anchorId);
    if (isAnchorKept)
        return removal.anchorId;
    const parentSearch = searchAncestorsForDrawnBlock(removal);
    if (parentSearch.selectedId !== null)
        return parentSearch.selectedId;
    if (parentSearch.hasHiddenParent)
        return null;
    return findChildToSelect(removal);
}
