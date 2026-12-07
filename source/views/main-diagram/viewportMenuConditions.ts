import { isAlreadyLinked } from '../../actions/edit/editor-connect.ts';
import { findDetachMove } from '../../actions/edit/editorDetachMerge.ts';
import type { EditorGraph, EditorNodeKind } from '../../model/editor-types.ts';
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
    return !isAlreadyLinked(context.graph, context.selectedIds[0], context.selectedIds[1]);
}

export function createArrowMovableCheck(findMove: typeof findDetachMove) {
    return (context: MenuContext) => typeof findMove(context.graph, context.selectedIds) !== 'string';
}
