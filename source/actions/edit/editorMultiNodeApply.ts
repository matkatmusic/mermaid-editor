import { codeBox } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import { renderEditorSelection } from '../../views/main-diagram/renderHelpers.ts';
import { isNodeDrawn } from '../navigation/filteredRouteViewState.ts';
import { appendEditorAction, applyEditorSource, selectEditorNode } from './editorActions.ts';

function filterDrawnNodeIds(ids: string[]) {
    const drawnIds: string[] = [];
    for (const id of ids) {
        const isDrawn = isNodeDrawn(id);
        if (isDrawn)
            drawnIds.push(id);
    }
    return drawnIds;
}

// applyEditorSource ends with an empty selection; the panel keeps its blocks.
export async function applySourceAndKeepSelection(source: string, ids: string[]) {
    await applyEditorSource(source);
    const drawnIds = filterDrawnNodeIds(ids);
    if (drawnIds.length <= 1) {
        selectEditorNode(drawnIds[0] ?? null);
        return;
    }
    const state = getState();
    state.multiSelectedNodeIds = drawnIds;
    renderEditorSelection();
    renderNodeInspector();
}

function setCollectingEdits(isCollectingEdits: boolean) {
    const state = getState();
    state.isCollectingEdits = isCollectingEdits;
}

function createEditCollectionActions(ids: string[]) {
    let sourceBefore = '';
    async function markEditCollectionStart() {
        sourceBefore = codeBox.value;
        setCollectingEdits(true);
    }
    async function saveCollectedEdits() {
        setCollectingEdits(false);
        if (codeBox.value === sourceBefore)
            return;
        await applySourceAndKeepSelection(codeBox.value, ids);
    }
    return { markEditCollectionStart, saveCollectedEdits };
}

// Single-node edits between the two queued steps change text only: one undo step, one save.
export function applyNodeEditsAsOneStep(appendNodeEdit: (id: string) => void) {
    const state = getState();
    const ids = [...state.multiSelectedNodeIds];
    const { markEditCollectionStart, saveCollectedEdits } = createEditCollectionActions(ids);
    appendEditorAction(markEditCollectionStart);
    for (const id of ids)
        appendNodeEdit(id);
    appendEditorAction(saveCollectedEdits);
}
