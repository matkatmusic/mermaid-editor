// import { codeBox, statusBox } from '../../app/dom.ts';
// import { codeBox, selectBox, statusBox } from '../../app/dom.ts';
// import { codeBox, currentFileName, selectBox, statusBox } from '../../app/dom.ts';
import { codeBox, copyFilePathBtn, currentFileName, statusBox } from '../../app/dom.ts';
import { phonePath, state } from '../../app/state.ts';
import { selectEditorNode } from '../edit/editor-actions.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { applyTypeMetadata, buildSourceInCurrentFileFormat, splitEditorMetadata } from '../../model/editor-metadata.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { applyMainZoom } from '../../views/main-diagram/zoom.ts';
// import { applyMainViewport, loadList, resetEditorHistory } from '../../views/header-bar/diagram-io.ts';
import { applyMainViewport, applyMainZoom } from '../../views/main-diagram/zoom.ts';
import { loadList } from '../../views/header-bar/diagram-io.ts';
import { resetEditorHistory } from '../edit/editor-history.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawer-open.ts';
import { DEFAULT_CLASS_LINES } from '../../model/class-lines.ts';
import { setLastSavedDiagramText } from './diagram-save-state.ts';
import { createDiagramWatcher } from './diagram-watcher.ts';
import { setViewChoicesFromMetadata } from '../../views/header-bar/view-choices.ts';
import { selectPhonePathToSelectedBlock } from '../navigation/phone-path-selection.ts';

type LoadedMetadata = ReturnType<typeof splitEditorMetadata>['metadata'];

function closeDiagramWatcher() {
    if (state.watcher) {
        state.watcher.close();
        state.watcher = null;
    }
}

function resetPhoneViewState() {
    phonePath.length = 0;
    state.filteredRouteView = null;
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.phoneStartNodeId = null;
}

function resetLoadedDiagramState(name: string, metadata: LoadedMetadata) {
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

function resetNewDiagramState() {
    state.currentName = null;
    state.openedFileHandle = null;
    state.loadedPath = null;
    sessionStorage.removeItem('tabOpenedFile');
    statusBox.textContent = '';
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.diagramScale = null;
    state.filteredRouteView = null;
    codeBox.readOnly = false;
    state.currentDecisionId = null;
}

async function resetEditorToNewDiagram() {
    closeDiagramWatcher();
    resetNewDiagramState();
    applyTypeMetadata(null);
    setViewChoicesFromMetadata(null);
    // codeBox.value = 'flowchart TD\n  B_NEW[New idea]';
    codeBox.value = ['flowchart TD', '  B_NEW[New idea]', ...DEFAULT_CLASS_LINES].join('\n');
    resetEditorHistory(codeBox.value);
    await render();
    applyMainViewport(null, getEditorGraph());
    loadList();
    setDrawerOpen(true);
}

// function loadSelectedDiagram() {
//   loadDiagram(selectBox.value);
// }
// selectBox.addEventListener('change', loadSelectedDiagram);

// The tooltip text is the full file path, and a tooltip cannot be selected.
async function copyLoadedFilePath() {
    await navigator.clipboard.writeText(currentFileName.title);
}

function closeFileMenu() {
    (document.getElementById('fileMenu') as HTMLDetailsElement).open = false;
}

export function registerDiagramLoadListeners() {
    document.getElementById('newBtn')!.addEventListener('click', resetEditorToNewDiagram);
    currentFileName.addEventListener('dblclick', copyLoadedFilePath);
    copyFilePathBtn.addEventListener('click', copyLoadedFilePath);
    document.getElementById('fileMenuItems')!.addEventListener('click', closeFileMenu);
}
