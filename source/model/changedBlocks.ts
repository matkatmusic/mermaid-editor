import { parseEditorGraph } from './editorGraphParse.ts';
import { listDecisionToBlockArrows } from './editorGraphParseChecks.ts';
import type { EditorGraph } from './editorTypes.ts';

function listArrowsOfBlock(graph: EditorGraph, blockId: string): string[] {
    const arrows: string[] = [];
    for (const edge of graph.edges) {
        const startsAtBlock = edge.from === blockId;
        const endsAtBlock = edge.to === blockId;
        const touchesBlock = startsAtBlock || endsAtBlock;
        if (touchesBlock)
            arrows.push(`${edge.from}>${edge.to}`);
    }
    return arrows.sort();
}

function isBlockChanged(graphBefore: EditorGraph, graphAfter: EditorGraph, blockId: string): boolean {
    const isInGraphBefore = graphBefore.nodes.has(blockId);
    const isInGraphAfter = graphAfter.nodes.has(blockId);
    const isInBothGraphs = isInGraphBefore && isInGraphAfter;
    if (!isInBothGraphs)
        return true;
    const arrowsBefore = listArrowsOfBlock(graphBefore, blockId).join(',');
    const arrowsAfter = listArrowsOfBlock(graphAfter, blockId).join(',');
    return arrowsBefore !== arrowsAfter;
}

// A block changes when it is added, removed, or gains or loses an arrow. Arrow text does not count.
export function findChangedBlockIds(graphBefore: EditorGraph, sourceAfter: string): string[] {
    const { graph: graphAfter, problems } = parseEditorGraph(sourceAfter);
    // The menu greys an item whose result points a decision at a block, and its hover still shows the changes.
    const hasOtherProblem = problems.length > listDecisionToBlockArrows(graphAfter).length;
    if (hasOtherProblem)
        throw new Error(`The diagram text after the action is not valid:\n${problems.join('\n')}`);
    const allBlockIds = new Set([...graphBefore.nodes.keys(), ...graphAfter.nodes.keys()]);
    const changedBlockIds: string[] = [];
    for (const blockId of allBlockIds) {
        const blockIsChanged = isBlockChanged(graphBefore, graphAfter, blockId);
        if (blockIsChanged)
            changedBlockIds.push(blockId);
    }
    return changedBlockIds;
}
