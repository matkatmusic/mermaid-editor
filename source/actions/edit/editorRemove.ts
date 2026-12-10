import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { buildBlockRemovedSource, buildChoiceRemovedSource } from '../../model/sourceEditRemoveBlock.ts';
import { buildChoicesRemovedSource } from '../../model/sourceEditRemoveChoices.ts';
import { buildSourceWithNodesDisconnected } from '../../model/sourceEditDisconnect.ts';
import { buildSourceWithNodesRemoved } from '../../model/sourceEditNodesRemoved.ts';
import { codeBox } from '../../app/dom.ts';
import { blockEditInFilteredRouteView } from '../navigation/filteredRouteViewState.ts';
import { executeEditorAction, selectEditorNode, setEditorActionPromise } from './editorActions.ts';
import { applyRemovalAndSelectNeighbor, blockRemovalThatBreaksRule } from './editorRemoveSelect.ts';

// // "Remove choices" on the decision is the only way to remove a choice.
export function removeChoice() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const removedId = state.selectedEditorNodeId;
    const newSource = buildChoiceRemovedSource(graph, state.selectedEditorNodeId);
    // Clear selection before committing so the saved metadata doesn't point at the node this removes.
    selectEditorNode(null);
    setEditorActionPromise(applyRemovalAndSelectNeighbor(newSource, removedId));
}

export function removeBlock() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const removedId = state.selectedEditorNodeId;
    const newSource = buildBlockRemovedSource(graph, state.selectedEditorNodeId);
    // Clear selection before committing so the saved metadata doesn't point at the node this removes.
    selectEditorNode(null);
    setEditorActionPromise(applyRemovalAndSelectNeighbor(newSource, removedId));
}

function isAnyNodeRemovalStopped(ids: string[]): boolean {
    // A choice in the list stops the whole delete.
    for (const id of ids) {
        const node = getEditorGraph().nodes.get(id);
        const isChoice = node?.kind === 'choice';
        if (isChoice)
            return true;
    }
    // One refused node stops the whole delete.
    for (const id of ids) {
        const isRefused = blockEditInFilteredRouteView('removeNode', id);
        if (isRefused)
            return true;
    }
    return false;
}

// "Connect Parent to Child and Delete Node" for a list of blocks. A decision keeps its first choice path.
export function removeNodesAndConnectParentsToChild(ids: string[]) {
    const isStopped = isAnyNodeRemovalStopped(ids);
    if (isStopped)
        return;
    const newSource = buildSourceWithNodesRemoved(codeBox.value, ids);
    const isRefusedByRule = blockRemovalThatBreaksRule(newSource);
    if (isRefusedByRule)
        return;
    const lastId = ids[ids.length - 1];
    function applyRemovalAndSelectLastNeighbor() {
        return applyRemovalAndSelectNeighbor(newSource, lastId);
    }
    // Clear selection before committing so the saved metadata doesn't point at a removed node.
    selectEditorNode(null);
    executeEditorAction(applyRemovalAndSelectLastNeighbor);
}

// "Disconnect Child and Delete Node" for a list of blocks.
export function removeNodesAndDisconnectChild(ids: string[]) {
    const isStopped = isAnyNodeRemovalStopped(ids);
    if (isStopped)
        return;
    const newSource = buildSourceWithNodesDisconnected(getEditorGraph(), ids);
    const lastId = ids[ids.length - 1];
    function applyRemovalAndSelectLastNeighbor() {
        return applyRemovalAndSelectNeighbor(newSource, lastId);
    }
    // Clear selection before committing so the saved metadata doesn't point at a removed node.
    selectEditorNode(null);
    executeEditorAction(applyRemovalAndSelectLastNeighbor);
}

export function removeChoices() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const questionId = state.selectedEditorNodeId;
    setEditorActionPromise(applyRemovalAndSelectNeighbor(buildChoicesRemovedSource(graph, questionId), questionId));
}
