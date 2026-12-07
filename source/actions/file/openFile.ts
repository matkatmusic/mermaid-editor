// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { applyTypeMetadata, buildSourceInCurrentFileFormat, splitEditorMetadata } from '../../model/editorMetadata.ts';
// import { codeBox, selectBox, statusBox } from '../../app/dom.ts';
// import { codeBox, openFileBtn, selectBox, statusBox } from '../../app/dom.ts';
import { codeBox, openFileBtn, statusBox } from '../../app/dom.ts';
// import { applyMainViewport, loadList, resetEditorHistory, setDrawerOpen } from '../../views/header-bar/diagramIo.ts';
import { loadList } from '../../views/header-bar/diagramIo.ts';
import { resetEditorHistory } from '../edit/editorHistory.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawerOpen.ts';
import { render } from '../../views/main-diagram/render.ts';
import { selectEditorNode } from '../edit/editorActions.ts';
import { selectPhonePathToSelectedBlock } from '../navigation/phonePathSelection.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { applyMainZoom } from '../../views/main-diagram/zoom.ts';
import { applyMainViewport, applyMainZoom } from '../../views/main-diagram/zoom.ts';
import { setLastSavedDiagramText } from './diagramSaveState.ts';
import { createDiagramWatcher } from './diagramWatcher.ts';
import { setViewChoicesFromMetadata } from '../../views/header-bar/viewChoices.ts';

// The server opens the macOS file dialog, so the full path is known.
export async function openFileFromDialog() {
    // let fileHandles;
    // try {
    //   fileHandles = await (window as any).showOpenFilePicker({ types: MMD_FILE_TYPES });
    // }
    // catch (error) {
    //   const isUserCancel = (error as DOMException).name === 'AbortError';
    //   if (!isUserCancel)
    //     throw error;
    //   console.log('User canceled Open File');
    //   return;
    // }
    // const [fileHandle] = fileHandles;
    // const file = await fileHandle.getFile();
    const openResponse = await fetch('/api/open-file');
    if (openResponse.status === 204) {
        console.log('User canceled Open File');
        return;
    }
    // const { path, text } = await openResponse.json();
    const { path, text }: { path: string; text: string } = await openResponse.json();
    renderOpenedFile(path, text);
}

export function registerOpenFileListeners() {
    openFileBtn.addEventListener('click', openFileFromDialog);
}

function resetStateForOpenedFile(path: string) {
    const state = getState();
    if (state.watcher) {
        state.watcher.close();
        state.watcher = null;
    }
    state.currentName = null;
    // state.openedFileHandle = fileHandle;
    state.openedFileHandle = null;
    state.loadedPath = path;
    // statusBox.textContent = path;
    statusBox.textContent = '';
    state.pathFolderHandle = null;
    state.filteredRouteView = null;
    codeBox.readOnly = false;
    resetPhoneStateForOpenedFile();
}

function resetPhoneStateForOpenedFile() {
    const state = getState();
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.phoneStartNodeId = null;
    state.diagramScale = null;
}

function applyOpenedFileMetadata(metadata: ReturnType<typeof splitEditorMetadata>['metadata'], text: string) {
    const state = getState();
    state.currentDecisionId = metadata?.lastSelectedNodeId ?? null;
    state.mainZoomPercent = metadata?.mainZoomPercent ?? 100;
    setViewChoicesFromMetadata(metadata);
    // codeBox.value = await file.text();
    codeBox.value = text;
    applyTypeMetadata(metadata);
    resetEditorHistory(codeBox.value);
}

function storeOpenedFile(path: string, text: string) {
    setLastSavedDiagramText(text);
    sessionStorage.setItem('tabOpenedFile', JSON.stringify({ path }));
    createDiagramWatcher(path, '/api/watch-opened?path=' + encodeURIComponent(path), '/api/opened-file?path=' + encodeURIComponent(path));
}

function selectLastSelectedNode(graph: ReturnType<typeof getEditorGraph>, metadata: ReturnType<typeof splitEditorMetadata>['metadata']) {
    const lastSelectedNodeId = metadata?.lastSelectedNodeId ?? '';
    const isLastSelectedNodeInGraph = graph.nodes.has(lastSelectedNodeId);
    if (isLastSelectedNodeInGraph)
        selectEditorNode(lastSelectedNodeId);
}

export async function renderOpenedFile(path: string, text: string) {
    // First, so a file that cannot be read throws before the save target changes.
    text = buildSourceInCurrentFileFormat(text);
    resetStateForOpenedFile(path);
    const { metadata } = splitEditorMetadata(text);
    applyOpenedFileMetadata(metadata, text);
    // selectBox.value = '';
    await render();
    applyMainZoom(false);
    loadList();
    setDrawerOpen(true);
    storeOpenedFile(path, text);
    const graph = getEditorGraph();
    selectLastSelectedNode(graph, metadata);
    applyMainViewport(metadata, graph);
    await selectPhonePathToSelectedBlock(graph);
    // await rewriteDecisionsAsHexagons();
}
