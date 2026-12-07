import { appendEditorAction } from '../../actions/edit/editor-actions.ts';
import { executeInspectorAction } from '../../actions/edit/editorInspectorActions.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from '../../actions/edit/editorRemove.ts';
import { blockEditInFilteredRouteView } from '../../actions/navigation/filteredRouteViewState.ts';
import { state } from '../../app/state.ts';

export function removeAndConnectSelection() {
    if (state.multiSelectedNodeIds.length >= 2) {
        removeNodesAndConnectParentsToChild([...state.multiSelectedNodeIds]);
        return;
    }
    executeInspectorAction('remove');
}

export function removeAndDisconnectSelection() {
    if (state.multiSelectedNodeIds.length >= 2) {
        removeNodesAndDisconnectChild([...state.multiSelectedNodeIds]);
        return;
    }
    executeInspectorAction('remove-disconnect-child');
}

export function addStandaloneBlockInView(addBlock: () => Promise<void>) {
    const isRefused = blockEditInFilteredRouteView('addStandaloneBlock', null);
    if (isRefused)
        return;
    appendEditorAction(addBlock);
}
