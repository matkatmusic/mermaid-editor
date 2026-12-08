import type { Edge } from './editorTypes.ts';
import { findUnusedChoices } from './routeEdges.ts';



// // One path at a time, depth first, each arrow once per path: the order of Export all paths.

// // The path with this number, or the last path when there are fewer. It walks one path further to know if a next path exists.

// Every start block (no incoming arrow), in the order the arrows list them.
export function findRoots(edges: Edge[]): string[] {
    const targetIds = new Set<string>();
    for (const [, to] of edges)
        targetIds.add(to);
    const startIds = new Set<string>();
    for (const [from] of edges) {
        const hasIncomingArrow = targetIds.has(from);
        if (hasIncomingArrow)
            continue;
        startIds.add(from);
    }
    return [...startIds];
}

// Depth first: each edge is used once per path; a path ends where no unused edge leaves the node.
function collectPaths(path: string[], usedEdges: Set<string>, edges: Edge[], paths: string[][]) {
    const current = path[path.length - 1];
    const unusedChoices = findUnusedChoices(current, usedEdges, edges);
    for (const to of unusedChoices) {
        const edgeKey = `${current}->${to}`;
        usedEdges.add(edgeKey);
        path.push(to);
        collectPaths(path, usedEdges, edges, paths);
        path.pop();
        usedEdges.delete(edgeKey);
    }
    if (!unusedChoices.length)
        paths.push([...path]);
}

export function listAllPathIds(edges: Edge[]): string[][] {
    const startNodes = findRoots(edges);
    const allPaths: string[][] = [];
    for (const startNode of startNodes) {
        const paths: string[][] = [];
        collectPaths([startNode], new Set(), edges, paths);
        allPaths.push(...paths);
    }
    return allPaths;
}
