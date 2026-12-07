import type { Edge } from './editor-types.ts';

// Each arrow between two neighbor blocks of the path, once.
export function buildPathEdges(pathIds: string[]): Edge[] {
    const edges: Edge[] = [];
    const listedKeys = new Set<string>();
    for (let i = 0; i + 1 < pathIds.length; i++) {
        const key = `${pathIds[i]} ${pathIds[i + 1]}`;
        const isKeyListed = listedKeys.has(key);
        if (isKeyListed)
            continue;
        listedKeys.add(key);
        edges.push([pathIds[i], pathIds[i + 1]]);
    }
    return edges;
}

// Every arrow that can be reached from the anchor block, once, nearest first.
export function collectDownstreamEdges(anchorId: string, edges: Edge[]): Edge[] {
    const downstreamEdges: Edge[] = [];
    const reachedIds = new Set([anchorId]);
    // A Set that grows during the loop is also visited, so this walks the blocks breadth first.
    for (const id of reachedIds) {
        for (const [from, to] of edges) {
            if (from !== id)
                continue;
            downstreamEdges.push([from, to]);
            reachedIds.add(to);
        }
    }
    return downstreamEdges;
}

export function getChoicesOf(id: string, edges: Edge[]): string[] {
    const found: string[] = [];
    for (const [from, to] of edges) {
        if (from === id)
            found.push(to);
    }
    return found;
}

// Each path uses an arrow once, and ends where no unused arrow leaves the block.
export function findUnusedChoices(id: string, usedEdges: Set<string>, edges: Edge[]): string[] {
    const unusedChoices: string[] = [];
    for (const to of getChoicesOf(id, edges)) {
        const isEdgeUsed = usedEdges.has(`${id}->${to}`);
        if (!isEdgeUsed)
            unusedChoices.push(to);
    }
    return unusedChoices;
}

function collectUnreachedChoices(id: string, reachedIds: Set<string>, edges: Edge[]): string[] {
    const unreachedChoices: string[] = [];
    for (const nextId of getChoicesOf(id, edges)) {
        const isNextReached = reachedIds.has(nextId);
        if (isNextReached)
            continue;
        reachedIds.add(nextId);
        unreachedChoices.push(nextId);
    }
    return unreachedChoices;
}

// A breadth-first search: the ids from one block to another, both included.
// An array that grows during the loop is also visited, so a shorter route comes first.
export function findShortestRouteIds(fromId: string, toId: string, edges: Edge[]): string[] {
    const routes: string[][] = [[fromId]];
    const reachedIds = new Set([fromId]);
    for (const route of routes) {
        const lastId = route[route.length - 1];
        if (lastId === toId)
            return route;
        for (const nextId of collectUnreachedChoices(lastId, reachedIds, edges))
            routes.push([...route, nextId]);
    }
    throw new Error(`No route leads from ${fromId} to ${toId}`);
}

// The arrows of the route and every arrow after its last block, each once.
export function listRouteAndDownstreamEdges(routeIds: string[], edges: Edge[]): Edge[] {
    const edgesByKey = new Map<string, Edge>();
    for (const edge of [...buildPathEdges(routeIds), ...collectDownstreamEdges(routeIds[routeIds.length - 1], edges)])
        edgesByKey.set(edge.join(' '), edge);
    return [...edgesByKey.values()];
}
