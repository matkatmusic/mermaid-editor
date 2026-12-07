// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
// import { renderEditorSelection, selectEditorNode } from './editor-actions.ts';
import { selectEditorNode } from './editorActions.ts';
import { renderEditorSelection } from '../../views/main-diagram/renderHelpers.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';

export function getSelectedNodeIds(): string[] {
    const state = getState();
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
    const state = getState();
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
