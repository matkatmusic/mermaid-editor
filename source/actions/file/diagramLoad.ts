// import { codeBox, statusBox } from '../../app/dom.ts';
// import { codeBox, selectBox, statusBox } from '../../app/dom.ts';
// import { codeBox, currentFileName, selectBox, statusBox } from '../../app/dom.ts';
import { codeBox, statusBox } from '../../app/dom.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { selectEditorNode } from '../edit/editorActions.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { applyTypeMetadata, buildSourceInCurrentFileFormat, splitEditorMetadata } from '../../model/editorMetadata.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { applyMainZoom } from '../../views/main-diagram/zoom.ts';
// import { applyMainViewport, loadList, resetEditorHistory } from '../../views/header-bar/diagramIo.ts';
import { applyMainViewport, applyMainZoom } from '../../views/main-diagram/zoom.ts';
import { loadList } from '../../views/header-bar/diagramIo.ts';
import { resetEditorHistory } from '../edit/editorHistory.ts';
import { setLastSavedDiagramText } from './diagramSaveState.ts';
import { createDiagramWatcher } from './diagramWatcher.ts';
import { setViewChoicesFromMetadata } from '../../views/header-bar/viewChoices.ts';
import { selectPhonePathToSelectedBlock } from '../navigation/phonePathSelection.ts';

type LoadedMetadata = ReturnType<typeof splitEditorMetadata>['metadata'];

export function closeDiagramWatcher() {
    const state = getState();
    if (state.watcher) {
        state.watcher.close();
        state.watcher = null;
    }
}

function resetPhoneViewState() {
    const state = getState();
    const phonePath = getPhonePath();
    phonePath.length = 0;
    state.filteredRouteView = null;
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.phoneStartNodeId = null;
}

function resetLoadedDiagramState(name: string, metadata: LoadedMetadata) {
    const state = getState();
    state.currentName = name;
    // sessionStorage.setItem('loadedDiagram', name);
    sessionStorage.setItem('tabOpenedFile', JSON.stringify({ name }));
    state.openedFileHandle = null;
    // statusBox.textContent = state.loadedPath ?? '';
    statusBox.textContent = '';
    resetPhoneViewState();
    codeBox.readOnly = false;
    state.diagramScale = null;
    state.currentDecisionId = metadata?.lastSelectedNodeId ?? null;
    state.mainZoomPercent = metadata?.mainZoomPercent ?? 100;
    // Before the drawing, because a hidden phone view changes the width of the main view.
    setViewChoicesFromMetadata(metadata);
}

function applyLoadedDiagramText(name: string, text: string, loadedPath: string | null): LoadedMetadata {
    closeDiagramWatcher();
    const state = getState();
    state.loadedPath = loadedPath;
    setLastSavedDiagramText(text);
    const { metadata } = splitEditorMetadata(text);
    applyTypeMetadata(metadata);
    resetLoadedDiagramState(name, metadata);
    return metadata;
}

async function renderLoadedText(text: string) {
    codeBox.value = text;
    resetEditorHistory(text);
    await render();
    applyMainZoom(false);
}

function getEditorGraphOrNull(): EditorGraph | null {
    try {
        return getEditorGraph();
    }
    catch {
    // render() has already surfaced the validation failure.
        return null;
    }
}

function selectSavedNodeAndApplyViewport(metadata: LoadedMetadata, graph: EditorGraph | null) {
    if (metadata) {
        const hasSavedSelection = graph?.nodes.has(metadata.lastSelectedNodeId ?? '');
        if (hasSavedSelection)
            selectEditorNode(metadata.lastSelectedNodeId);
    }
    if (graph)
        applyMainViewport(metadata, graph);
}

export async function loadDiagram(name: string) {
    const diagramResponse = await fetch('/api/diagrams/' + encodeURIComponent(name));
    // First, so a file that cannot be read throws before the save target changes.
    const text = buildSourceInCurrentFileFormat(await diagramResponse.text());
    const metadata = applyLoadedDiagramText(name, text, diagramResponse.headers.get('X-Diagram-Path'));
    await renderLoadedText(text);
    const graph = getEditorGraphOrNull();
    selectSavedNodeAndApplyViewport(metadata, graph);
    loadList();
    createDiagramWatcher(name);
    // Last, so a block that no phone path reaches cannot stop the steps above.
    if (graph)
        await selectPhonePathToSelectedBlock(graph);
    // await rewriteDecisionsAsHexagons();
}
