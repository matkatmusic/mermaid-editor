// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';
// import { listSubgraphIds } from './editorParse.ts';
import { listSubgraphIds } from './editorSubgraphLine.ts';
import { replaceBlockTextsWithUnderscores } from './editorEdgeLine.ts';

// export function parseEdges(text: string) {
//     const edges: Edge[] = [];
//     const subgraphIds = listSubgraphIds(text.split('\n'));
//     for (const rawLine of text.split('\n')) {
//         const line = rawLine.trim();
//         const isComment = line.startsWith('%%');
//         // const hasArrow = line.includes('-->');
//         const hasArrow = replaceBlockTextsWithUnderscores(line).includes('-->');
//         const skipLine = isComment || !hasArrow;
//         if (skipLine)
//             continue;
//         const ids = [];
//         // for (const s of line.split('-->')) {
//         // A label arrow `A -- yes --> B` is one arrow, so its label is not part of an id.
//         for (const s of line.split(/(?<!-)--\s+(?:"[^"]*"|.+?)\s*-->|-->(?:\s*\|(?:"[^"]*"|[^|]*)\|)?/)) {
//             ids.push(s.trim());
//         }
//         // for (let i = 0; i + 1 < ids.length; i++)
//         //   edges.push([ids[i], ids[i + 1]]);
//         for (let i = 0; i + 1 < ids.length; i++) {
//             if (subgraphIds.has(ids[i]))
//                 continue;
//             if (subgraphIds.has(ids[i + 1]))
//                 continue;
//             edges.push([ids[i], ids[i + 1]]);
//         }
//     }
//     return edges;
// }

function splitEdgeLineIntoIds(line: string): string[] {
    const ids: string[] = [];
    // In `A -- yes --> B`, the label is not part of an id.
    for (const s of line.split(/(?<!-)--\s+(?:"[^"]*"|.+?)\s*-->|-->(?:\s*\|(?:"[^"]*"|[^|]*)\|)?/))
        ids.push(s.trim());
    return ids;
}

function appendEdgesOfIds(ids: string[], subgraphIds: Set<string>, edges: Edge[]) {
    for (let i = 0; i + 1 < ids.length; i++) {
        const isFromSubgraph = subgraphIds.has(ids[i]);
        if (isFromSubgraph)
            continue;
        const isToSubgraph = subgraphIds.has(ids[i + 1]);
        if (isToSubgraph)
            continue;
        edges.push([ids[i], ids[i + 1]]);
    }
}

export function parseEdges(text: string) {
    const edges: Edge[] = [];
    const subgraphIds = listSubgraphIds(text.split('\n'));
    for (const rawLine of text.split('\n')) {
        const line = rawLine.trim();
        const isComment = line.startsWith('%%');
        const hasArrow = replaceBlockTextsWithUnderscores(line).includes('-->');
        const skipLine = isComment || !hasArrow;
        if (skipLine)
            continue;
        const ids = splitEdgeLineIntoIds(line);
        appendEdgesOfIds(ids, subgraphIds, edges);
    }
    return edges;
}
