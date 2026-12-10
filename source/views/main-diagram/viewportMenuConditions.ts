import { isAlreadyLinked } from '../../actions/edit/editorConnect.ts';
import { findMergeMove } from '../../actions/edit/editorDetachMerge.ts';
import type { EditorGraph, EditorNodeKind } from '../../model/editorTypes.ts';
import { buildSourceWithNodesSwapped } from '../../model/sourceEditSwap.ts';

export interface MenuContext {
    graph: EditorGraph;
    selectedIds: string[];
}

export interface MenuItem {
    text: string;
    action: string;
    isShown: (context: MenuContext) => boolean;
    run: () => void;
    // The diagram text after the action, for the hover: no save, no draw, no undo step.
    buildSourceAfter: (context: MenuContext) => string;
}

export function isOneNodeOfKind(...kinds: EditorNodeKind[]) {
    return (context: MenuContext) => {
        if (context.selectedIds.length !== 1)
            return false;
        return kinds.includes(context.graph.nodes.get(context.selectedIds[0])!.kind);
    };
}

// One block with exactly 1 child, and 1 or more parents that are all blocks or choices.
export function isBlockConvertibleToLeading(context: MenuContext) {
    if (!isOneNodeOfKind('block')(context))
        return false;
    const nodeId = context.selectedIds[0];
    let numberOfParents = 0;
    let numberOfChildren = 0;
    for (const edge of context.graph.allEdges) {
        if (edge.from === nodeId)
            numberOfChildren++;
        if (edge.to === nodeId) {
            // A subgraph has no kind, so it is not an allowed parent.
            const parentKind = context.graph.nodes.get(edge.from)?.kind;
            const isAllowedParent = parentKind === 'block' || parentKind === 'choice';
            if (!isAllowedParent)
                return false;
            numberOfParents++;
        }
    }
    if (numberOfParents === 0)
        return false;
    return numberOfChildren === 1;
}

// One block or several, and none of them is a choice.
export function isRemovableSelection(context: MenuContext) {
    if (context.selectedIds.length === 0)
        return false;
    for (const id of context.selectedIds) {
        const isChoice = context.graph.nodes.get(id)!.kind === 'choice';
        if (isChoice)
            return false;
    }
    return true;
}

export function isPairOfBlocksThatSwapChangesText(context: MenuContext) {
    if (context.selectedIds.length !== 2)
        return false;
    const [firstId, secondId] = context.selectedIds;
    for (const id of context.selectedIds) {
        const isBlock = context.graph.nodes.get(id)!.kind === 'block';
        if (!isBlock)
            return false;
    }
    return buildSourceWithNodesSwapped(context.graph, firstId, secondId) !== context.graph.lines.join('\n');
}

export function isPairNotLinked(context: MenuContext) {
    if (context.selectedIds.length !== 2)
        return false;
    const [firstId, secondId] = context.selectedIds;
    const isFromDecision = context.graph.nodes.get(firstId)!.kind === 'question';
    if (isFromDecision) {
        const isToBlock = context.graph.nodes.get(secondId)!.kind === 'block';
        if (isToBlock)
            return false;
    }
    return !isAlreadyLinked(context.graph, firstId, secondId);
}

export function createArrowMovableCheck(findMove: typeof findMergeMove) {
    return (context: MenuContext) => typeof findMove(context.graph, context.selectedIds) !== 'string';
}
