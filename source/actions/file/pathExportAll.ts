// import { classesMenuBtn, codeBox, destinationRow, nodeActions, nodeAlignRow, nodeClassRow, nodeInspectorActions, nodeInspectorRemovalPreview, nodeLevelRow, nodeTextInput, openFileBtn, phoneDiagramBox, selectBox } from '../../app/dom.ts';
// import { classesMenuBtn, codeBox, destinationRow, multiNodeActions, nodeActions, nodeAlignRow, nodeClassRow, nodeInspectorActions, nodeInspectorRemovalPreview, nodeLevelRow, nodeTextInput, openFileBtn, phoneDiagramBox, selectBox } from '../../app/dom.ts';
import { classesMenuBtn, codeBox, destinationRow, multiNodeActions, nodeActions, nodeAlignRow, nodeClassRow, nodeInspectorActions, nodeInspectorRemovalPreview, nodeLevelRow, nodeTextInput, openFileBtn, phoneDiagramBox } from '../../app/dom.ts';
// import type { Edge } from '../../app/dom.ts';
import type { Edge } from '../../model/editorTypes.ts';
// import { parseEdges } from './diagram-source.ts';
// import { findUnusedChoices } from './path-view-model.ts';
// import { findUnusedChoices, isViewLimitingEdits } from '../../model/path-view-model.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';
import { listAllPathIds } from '../../model/pathWalk.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { setStatus } from '../../views/header-bar/diagramIo.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
// import { findRoots } from '../../model/phoneRender.ts';
import { buildChosenPathSource } from '../../model/pathExport.ts';
import { selectPathFolder, writeToOpenedFileFolder, writeToServerDiagrams } from './pathWrite.ts';
import { updateHistoryButtons } from '../../views/header-bar/historyButtons.ts';

function buildAllPathSources(): string[] {
    // for (const ids of listAllPathIds(parseEdges(codeBox.value)))
    // The parsed graph reads an arrow with a label; parseEdges does not.
    // const edges: Edge[] = getEditorGraph().edges.map((edge) => [edge.from, edge.to]);
    const edges: Edge[] = [];
    for (const edge of getEditorGraph().edges)
        edges.push([edge.from, edge.to]);
    const sources: string[] = [];
    for (const ids of listAllPathIds(edges))
    // sources.push(buildChosenPathSource(ids));
        sources.push(buildChosenPathSource(ids, getEditorGraph()));
    return sources;
}

async function writePathSourcesToServerDiagrams(diagramName: string, sources: string[]) {
    setStatus(`Writing 0/${sources.length} paths`);
    for (let writtenCount = 1; writtenCount <= sources.length; writtenCount++) {
        await writeToServerDiagrams(diagramName, sources[writtenCount - 1]);
        setStatus(`Writing ${writtenCount}/${sources.length} paths`);
    }
}

function getOpenedFileNameOrThrow(): string {
    const state = getState();
    const openedFileName = state.openedFileHandle?.name ?? state.loadedPath?.split('/').pop();
    if (!openedFileName)
        throw new Error('Save the diagram before exporting all paths');
    return openedFileName;
}

async function writePathSourcesToOpenedFileFolder(sources: string[]): Promise<boolean> {
    const openedFileName = getOpenedFileNameOrThrow();
    const hasFolder = await selectPathFolder();
    if (!hasFolder) {
        console.log('User canceled Export all paths');
        return false;
    }
    setStatus(`Writing 0/${sources.length} paths`);
    for (let writtenCount = 1; writtenCount <= sources.length; writtenCount++) {
        await writeToOpenedFileFolder(openedFileName, sources[writtenCount - 1]);
        setStatus(`Writing ${writtenCount}/${sources.length} paths`);
    }
    return true;
}

export async function writeAllPaths() {
    const state = getState();
    const sources = buildAllPathSources();
    if (state.currentName)
        await writePathSourcesToServerDiagrams(state.currentName, sources);
    else {
        const wasWritten = await writePathSourcesToOpenedFileFolder(sources);
        if (!wasWritten)
            return;
    }
    setStatus(`Wrote ${sources.length} paths`);
}

function setInspectorPanelsInert(isInert: boolean) {
    nodeActions.inert = isInert;
    nodeTextInput.inert = isInert;
    nodeClassRow.inert = isInert;
    nodeLevelRow.inert = isInert;
    nodeAlignRow.inert = isInert;
    nodeInspectorActions.inert = isInert;
    destinationRow.inert = isInert;
    nodeInspectorRemovalPreview.inert = isInert;
    multiNodeActions.inert = isInert;
}

function disableDiagramEdits() {
    (document.getElementById('newBtn') as HTMLButtonElement).disabled = true;
    (openFileBtn as HTMLButtonElement).disabled = true;
    // selectBox.disabled = true;
    (classesMenuBtn as HTMLButtonElement).disabled = true;
    (document.getElementById('editorUndoBtn') as HTMLButtonElement).disabled = true;
    (document.getElementById('editorRedoBtn') as HTMLButtonElement).disabled = true;
    setInspectorPanelsInert(true);
    phoneDiagramBox.classList.add('writing-all-paths');
    codeBox.readOnly = true;
    (document.getElementById('exportAllPathsBtn') as HTMLButtonElement).disabled = true;
}

function enableDiagramEdits() {
    const state = getState();
    (document.getElementById('newBtn') as HTMLButtonElement).disabled = false;
    (openFileBtn as HTMLButtonElement).disabled = false;
    // selectBox.disabled = false;
    (classesMenuBtn as HTMLButtonElement).disabled = false;
    // (document.getElementById('editorUndoBtn') as HTMLButtonElement).disabled = false; (document.getElementById('editorRedoBtn') as HTMLButtonElement).disabled = false;
    updateHistoryButtons();
    setInspectorPanelsInert(false);
    phoneDiagramBox.classList.remove('writing-all-paths');
    // codeBox.readOnly = false;
    // A filtered route view keeps the source editor read-only.
    // codeBox.readOnly = state.pathView !== null;
    codeBox.readOnly = isViewLimitingEdits(state.filteredRouteView);
    (document.getElementById('exportAllPathsBtn') as HTMLButtonElement).disabled = false;
}

async function writeAllPathsWithEditsDisabled() {
    disableDiagramEdits();
    try {
        await writeAllPaths();
    }
    finally {
        enableDiagramEdits();
    }
}

function closeViewOptionsMenu() {
    (document.getElementById('viewOptionsMenu') as HTMLDetailsElement).open = false;
}

export function registerExportAllPathsListeners() {
    const exportAllPathsBtn = document.getElementById('exportAllPathsBtn')!;
    exportAllPathsBtn.addEventListener('click', writeAllPathsWithEditsDisabled);
    exportAllPathsBtn.addEventListener('click', closeViewOptionsMenu);
}
