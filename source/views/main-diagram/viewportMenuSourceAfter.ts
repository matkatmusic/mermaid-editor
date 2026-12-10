import { buildSourceWithArrowMoved } from '../../actions/edit/editorConnect.ts';
// import { findDetachMove } from '../../actions/edit/editorDetachMerge.ts';
import { findMergeMove } from '../../actions/edit/editorDetachMerge.ts';
import type { ArrowMove } from '../../actions/edit/editorDetachMerge.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildBlockRemovedSource } from '../../model/sourceEditRemoveBlock.ts';
import { buildQuestionRemovedSource } from '../../model/sourceEditRemoveQuestion.ts';
import { buildSourceWithNodesRemoved } from '../../model/sourceEditNodesRemoved.ts';
import type { MenuContext } from './viewportMenuConditions.ts';

// The text functions of the actions on one selected block take the graph and the id.
export function buildSourceAfterOneBlock(buildSource: (graph: EditorGraph, nodeId: string) => string) {
    return (context: MenuContext) => buildSource(context.graph, context.selectedIds[0]);
}

export function buildSourceAfterNoChange(context: MenuContext) {
    return context.graph.lines.join('\n');
}

function getChoiceIdsOfNode(graph: EditorGraph, nodeId: string) {
    const choiceIds: string[] = [];
    for (const edge of graph.edges) {
        const isChoiceOfNode = edge.from === nodeId;
        if (isChoiceOfNode)
            choiceIds.push(edge.to);
    }
    return choiceIds;
}

export function buildSourceAfterRemoveAndDelink(context: MenuContext) {
    if (context.selectedIds.length >= 2)
        return buildSourceWithNodesRemoved(context.graph.lines.join('\n'), context.selectedIds);
    const nodeId = context.selectedIds[0];
    const kind = context.graph.nodes.get(nodeId)!.kind;
    if (kind === 'block')
        return buildBlockRemovedSource(context.graph, nodeId);
    const choiceIds = getChoiceIdsOfNode(context.graph, nodeId);
    // A decision with no choice has no path to keep.
    if (choiceIds.length === 0)
        return buildSourceWithNodesRemoved(context.graph.lines.join('\n'), [nodeId]);
    return buildQuestionRemovedSource(context.graph, nodeId, choiceIds, 0);
}

// export function buildSourceAfterArrowMove(findMove: typeof findDetachMove) {
export function buildSourceAfterArrowMove(findMove: typeof findMergeMove) {
    return (context: MenuContext) => buildSourceWithArrowMoved(context.graph, findMove(context.graph, context.selectedIds) as ArrowMove);
}
