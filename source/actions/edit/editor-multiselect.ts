import { state } from '../../app/state.ts';
// import { renderEditorSelection, selectEditorNode } from './editor-actions.ts';
import { selectEditorNode } from './editor-actions.ts';
import { renderEditorSelection } from '../../views/main-diagram/render-helpers.ts';
import { renderNodeInspector } from '../../views/inspector/node-inspector.ts';

export function getSelectedNodeIds(): string[] {
    if (state.multiSelectedNodeIds.length)
        return state.multiSelectedNodeIds;
    if (state.selectedEditorNodeId)
        return [state.selectedEditorNodeId];
    return [];
}

function computeToggledIds(currentIds: string[], id: string): string[] {
    const nextIds: string[] = [];
    const idIsSelected = currentIds.includes(id);
    for (const currentId of currentIds) {
        const isToggledId = currentId === id;
        if (!isToggledId)
            nextIds.push(currentId);
    }
    if (!idIsSelected)
        nextIds.push(id);
    return nextIds;
}

export function toggleNodeInSelection(id: string) {
    const nextIds = computeToggledIds(getSelectedNodeIds(), id);
    if (nextIds.length <= 1) {
        selectEditorNode(nextIds[0] ?? null);
        return;
    }
    selectEditorNode(null);
    state.multiSelectedNodeIds = nextIds;
    renderEditorSelection();
    renderNodeInspector();
}
