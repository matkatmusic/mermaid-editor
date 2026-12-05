import { listSubgraphIds, parseSubgraphLine } from './editor-subgraph-line.ts';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { SUBGRAPH_PREFIX, buildSubgraphTitledSource, findSubgraph } from './subgraph.ts';
import { buildSubgraphRenamedSource } from './subgraph-rename.ts';

// Maps each unprefixed subgraph id to its SG_ id; a taken id gets a number.
export function findSubgraphPrefixRenames(lines: string[]) {
    const usedIds = listSubgraphIds(lines);
    const renames = new Map<string, string>();
    for (const id of listSubgraphIds(lines)) {
        const hasPrefix = id.startsWith(SUBGRAPH_PREFIX);
        if (hasPrefix)
            continue;
        let newId = SUBGRAPH_PREFIX + id;
        for (let number = 2; usedIds.has(newId); number++)
            newId = `${SUBGRAPH_PREFIX}${id}_${number}`;
        usedIds.add(newId);
        renames.set(id, newId);
    }
    return renames;
}

export function buildSubgraphPrefixedSource(source: string, renames: Map<string, string>) {
    let prefixedSource = source;
    // for (const [oldId, newId] of renames)
    //     prefixedSource = buildSubgraphRenamedSource(parseEditorGraph(prefixedSource).graph, oldId, newId);
    for (const [oldId, newId] of renames) {
        const graph = parseEditorGraph(prefixedSource).graph;
        const oldLine = graph.lines[findSubgraph(graph.lines, oldId)!.lineIndex];
        prefixedSource = buildSubgraphRenamedSource(graph, oldId, newId);
        // A box with no [title] draws its id, so the old id becomes the title.
        // const hasNoTitle = !oldLine.includes('[');
        const hasNoTitle = parseSubgraphLine(oldLine)!.title === undefined;
        if (hasNoTitle) {
            const renamedLines = prefixedSource.split('\n');
            prefixedSource = buildSubgraphTitledSource(renamedLines, findSubgraph(renamedLines, newId)!, oldId);
        }
    }
    return prefixedSource;
}
