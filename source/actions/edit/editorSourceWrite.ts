// declare const mermaid: any; declare const mermaid: import('mermaid').Mermaid;
import type { Mermaid } from 'mermaid';
// import { buildSourceWithMetadata, setEditorActionPromise } from '../../model/editor-metadata.ts';
import { buildSourceWithMetadata } from '../../model/editorMetadata.ts';
// import { codeBox, nodeActions, selectedNodeBox } from '../../app/dom.ts';
// import { codeBox, nodeActions, outputBox, selectedNodeBox } from '../../app/dom.ts';
import { codeBox, outputBox } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
import { updateHistoryButtons } from '../../views/header-bar/historyButtons.ts';
import { closeViewWithoutRoute } from '../navigation/filteredRouteViewState.ts';

export function getMermaidLibrary(): Mermaid {
    return (globalThis as unknown as { mermaid: Mermaid }).mermaid;
}

export function buildEditorSourceWithMetadata(source: string): string {
    const state = getState();
    // source = buildSourceWithMetadata(source);
    // source = buildSourceWithMetadata(source, { lastSelectedNodeId: state.selectedEditorNodeId, outputScrollLeft: outputBox.scrollLeft, outputScrollTop: outputBox.scrollTop, mainZoomPercent: state.mainZoomPercent });
    return buildSourceWithMetadata(source, { lastSelectedNodeId: state.selectedEditorNodeId, outputScrollLeft: outputBox.scrollLeft, outputScrollTop: outputBox.scrollTop, mainZoomPercent: state.mainZoomPercent, phoneViewShown: state.phoneViewShown, drawerFontSizePx: state.drawerFontSizePx, inspectorFontSizePx: state.inspectorFontSizePx });
}

function pushEditorHistoryEntry(source: string) {
    const state = getState();
    state.editorHistory = state.editorHistory.slice(0, state.editorHistoryIndex + 1);
    state.editorHistory.push(source);
    state.editorHistoryIndex = state.editorHistory.length - 1;
}

export async function writeEditorSourceAndRender(source: string, options?: { recordHistory?: boolean }) {
    codeBox.value = source;
    const recordHistory = options?.recordHistory !== false;
    if (recordHistory)
        pushEditorHistoryEntry(source);
    // // An Undo or a Redo replaces the text: the drawer's own undo must not cross it.
    // else
    //   codeBox.clearUndoHistory();
    // Each write here replaces the text: the drawer's own undo must not cross it.
    codeBox.clearUndoHistory();
    updateHistoryButtons();
    closeViewWithoutRoute();
    await render();
}
