import { parseEditorGraph } from './editor-graph-parse.ts';
import type { EditorGraph } from './editor-types.ts';

function listArrowsOfBlock(graph: EditorGraph, blockId: string): string[] {
    const touchingEdges = graph.edges.filter((edge) => edge.from === blockId || edge.to === blockId);
    return touchingEdges.map((edge) => `${edge.from}>${edge.to}`).sort();
}

// A block changes when the action adds it, removes it, or gives it or takes from it an arrow. The text of an arrow does not count.
export function findChangedBlockIds(graphBefore: EditorGraph, sourceAfter: string): string[] {
    const { graph: graphAfter, problems } = parseEditorGraph(sourceAfter);
    if (problems.length)
        throw new Error(`The diagram text after the action is not valid:\n${problems.join('\n')}`);
    const allBlockIds = new Set([...graphBefore.nodes.keys(), ...graphAfter.nodes.keys()]);
    const changedBlockIds: string[] = [];
    for (const blockId of allBlockIds) {
        const isInBothGraphs = graphBefore.nodes.has(blockId) && graphAfter.nodes.has(blockId);
        if (!isInBothGraphs) {
            changedBlockIds.push(blockId);
            continue;
        }
        const arrowsBefore = listArrowsOfBlock(graphBefore, blockId).join(',');
        const arrowsAfter = listArrowsOfBlock(graphAfter, blockId).join(',');
        if (arrowsBefore !== arrowsAfter)
            changedBlockIds.push(blockId);
    }
    return changedBlockIds;
}
