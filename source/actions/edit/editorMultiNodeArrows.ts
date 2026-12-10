import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildSourceWithNodesSwapped } from '../../model/sourceEditSwap.ts';
import { buildSourceWithArrowMoved, buildSourceWithNodesLinked, isAlreadyLinked } from './editorConnect.ts';
// import { findDetachMove, findMergeMove, type ArrowMove } from './editorDetachMerge.ts';
import { findMergeMove, type ArrowMove } from './editorDetachMerge.ts';
import { appendEditorAction } from './editorActions.ts';
import { applySourceAndKeepSelection } from './editorMultiNodeApply.ts';

export function applySwapToSelectedNodes() {
    // A filtered route view allows this change.
    const state = getState();
    const ids = [...state.multiSelectedNodeIds];
    async function applySwap() {
        await applySourceAndKeepSelection(buildSourceWithNodesSwapped(getEditorGraph(), ids[0], ids[1]), ids);
    }
    appendEditorAction(applySwap);
}

// One arrow from the node that was selected first to the node that was selected second.
export function addArrowBetweenSelectedNodes() {
    const state = getState();
    const ids = [...state.multiSelectedNodeIds];
    async function applyLink() {
        const graph = getEditorGraph();
        // A second fast push comes before the button is off.
        const isLinked = isAlreadyLinked(graph, ids[0], ids[1]);
        if (isLinked)
            return;
        await applySourceAndKeepSelection(buildSourceWithNodesLinked(graph, ids[0], ids[1]), ids);
    }
    appendEditorAction(applyLink);
}

export function moveArrowOfSelectedNodes(findMove: (graph: EditorGraph, ids: string[]) => ArrowMove | string) {
    const state = getState();
    const ids = [...state.multiSelectedNodeIds];
    async function applyMove() {
        const graph = getEditorGraph();
        const move = findMove(graph, ids);
        // A second fast push comes before the button is off.
        if (typeof move === 'string')
            return;
        await applySourceAndKeepSelection(buildSourceWithArrowMoved(graph, move), ids);
    }
    appendEditorAction(applyMove);
}

// The other button takes this button's place, so the second click of a double click does nothing.
// function splitOffSelectedNode(event: MouseEvent) {
//     if (event.detail > 1)
//         return;
//     moveArrowOfSelectedNodes(findDetachMove);
// }

function mergeSelectedNodes(event: MouseEvent) {
    if (event.detail > 1)
        return;
    moveArrowOfSelectedNodes(findMergeMove);
}
