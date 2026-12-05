import type { Edge } from './editor-types.ts';
import { findUnusedChoices } from './route-edges.ts';

// export interface NumberedPath {
//     pathNumber: number;
//     pathIds: string[];
//     hasNextPath: boolean;
// }

// function* walkPathsFrom(path: string[], usedEdges: Set<string>, edges: Edge[]): Generator<string[]> {
//     const current = path[path.length - 1];
//     let hasUnusedEdge = false;
//     for (const [from, to] of edges) {
//         if (from !== current)
//             continue;
//         const edgeKey = `${from}->${to}`;
//         if (usedEdges.has(edgeKey))
//             continue;
//         hasUnusedEdge = true;
//         usedEdges.add(edgeKey);
//         path.push(to);
//         yield* walkPathsFrom(path, usedEdges, edges);
//         path.pop();
//         usedEdges.delete(edgeKey);
//     }
//     if (!hasUnusedEdge)
//         yield [...path];
// }

// // One path at a time, depth first, each arrow once per path: the order of Export all paths.
// export function* walkPaths(startIds: string[], edges: Edge[]): Generator<string[]> {
//     for (const startId of startIds)
//         yield* walkPathsFrom([startId], new Set(), edges);
// }

// // The path with this number, or the last path when there are fewer. It walks one path further to know if a next path exists.
// export function findPathByNumber(startIds: string[], edges: Edge[], pathNumber: number): NumberedPath {
//     let found: NumberedPath | undefined;
//     for (const pathIds of walkPaths(startIds, edges)) {
//         if (found?.pathNumber === pathNumber) {
//             found.hasNextPath = true;
//             break;
//         }
//         const nextNumber = (found?.pathNumber ?? 0) + 1;
//         found = { pathNumber: nextNumber, pathIds, hasNextPath: false };
//     }
//     if (!found)
//         throw new Error('The diagram has no path from a start block');
//     return found;
// }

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
    // const current = path[path.length - 1];
    // let hasUnusedEdge = false;
    // for (const [from, to] of edges) {
    //   const edgeKey = `${from}->${to}`;
    //   const isUnusedOutgoing = from === current && !usedEdges.has(edgeKey);
    //   if (!isUnusedOutgoing)
    //     continue;
    //   hasUnusedEdge = true;
    //   usedEdges.add(edgeKey);
    //   path.push(to);
    //   collectPaths(path, usedEdges, edges, paths);
    //   path.pop();
    //   usedEdges.delete(edgeKey);
    // }
    // if (!hasUnusedEdge)
    //   paths.push([...path]);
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
