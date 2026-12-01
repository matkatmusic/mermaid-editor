// import { classesMenuBtn, codeBox, destinationRow, nodeActions, nodeAlignRow, nodeClassRow, nodeInspectorActions, nodeInspectorRemovalPreview, nodeLevelRow, nodeTextInput, openFileBtn, phoneDiagramBox, selectBox } from '../../app/dom.ts';
// import { classesMenuBtn, codeBox, destinationRow, multiNodeActions, nodeActions, nodeAlignRow, nodeClassRow, nodeInspectorActions, nodeInspectorRemovalPreview, nodeLevelRow, nodeTextInput, openFileBtn, phoneDiagramBox, selectBox } from '../../app/dom.ts';
import { classesMenuBtn, codeBox, destinationRow, multiNodeActions, nodeActions, nodeAlignRow, nodeClassRow, nodeInspectorActions, nodeInspectorRemovalPreview, nodeLevelRow, nodeTextInput, openFileBtn, phoneDiagramBox } from '../../app/dom.ts';
// import type { Edge } from '../../app/dom.ts';
import type { Edge } from '../../model/editor-types.ts';
// import { parseEdges } from './diagram-source.ts';
// import { findUnusedChoices } from './path-view-model.ts';
// import { findUnusedChoices, isViewLimitingEdits } from '../../model/path-view-model.ts';
import { isViewLimitingEdits, listAllPathIds } from '../../model/filtered-route-view-model.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { setStatus } from '../../views/header-bar/diagram-io.ts';
import { state } from '../../app/state.ts';
// import { findRoots } from '../../model/phone-render.ts';
import { buildChosenPathSource } from '../../model/path-export.ts';
import { selectPathFolder, writeToOpenedFileFolder, writeToServerDiagrams } from './path-write.ts';
import { updateHistoryButtons } from '../../views/header-bar/history-buttons.ts';

export async function writeAllPaths() {
  const sources: string[] = [];
  // for (const ids of listAllPathIds(parseEdges(codeBox.value)))
  // The parsed graph reads an arrow with a label; parseEdges does not.
  const edges: Edge[] = getEditorGraph().edges.map((edge) => [edge.from, edge.to]);
  for (const ids of listAllPathIds(edges))
    // sources.push(buildChosenPathSource(ids));
    sources.push(buildChosenPathSource(ids, getEditorGraph()));
  if (state.currentName) {
    setStatus(`Writing 0/${sources.length} paths`);
    for (let writtenCount = 1; writtenCount <= sources.length; writtenCount++) {
      await writeToServerDiagrams(state.currentName, sources[writtenCount - 1]);
      setStatus(`Writing ${writtenCount}/${sources.length} paths`);
    }
  }
  else {
    const openedFileName = state.openedFileHandle?.name ?? state.loadedPath?.split('/').pop();
    if (!openedFileName)
      throw new Error('Save the diagram before exporting all paths');
    const hasFolder = await selectPathFolder();
    if (!hasFolder) {
      console.log('User canceled Export all paths');
      return;
    }
    setStatus(`Writing 0/${sources.length} paths`);
    for (let writtenCount = 1; writtenCount <= sources.length; writtenCount++) {
      await writeToOpenedFileFolder(openedFileName, sources[writtenCount - 1]);
      setStatus(`Writing ${writtenCount}/${sources.length} paths`);
    }
  }
  setStatus(`Wrote ${sources.length} paths`);
}

function disableDiagramEdits() {
  (document.getElementById('newBtn') as HTMLButtonElement).disabled = true;
  (openFileBtn as HTMLButtonElement).disabled = true;
  // selectBox.disabled = true;
  (classesMenuBtn as HTMLButtonElement).disabled = true;
  (document.getElementById('editorUndoBtn') as HTMLButtonElement).disabled = true;
  (document.getElementById('editorRedoBtn') as HTMLButtonElement).disabled = true;
  nodeActions.inert = true;
  nodeTextInput.inert = true;
  nodeClassRow.inert = true;
  nodeLevelRow.inert = true;
  nodeAlignRow.inert = true;
  nodeInspectorActions.inert = true;
  destinationRow.inert = true;
  nodeInspectorRemovalPreview.inert = true;
  multiNodeActions.inert = true;
  phoneDiagramBox.classList.add('writing-all-paths');
  codeBox.readOnly = true;
  (document.getElementById('exportAllPathsBtn') as HTMLButtonElement).disabled = true;
}

function enableDiagramEdits() {
  (document.getElementById('newBtn') as HTMLButtonElement).disabled = false;
  (openFileBtn as HTMLButtonElement).disabled = false;
  // selectBox.disabled = false;
  (classesMenuBtn as HTMLButtonElement).disabled = false;
  // (document.getElementById('editorUndoBtn') as HTMLButtonElement).disabled = false;
  // (document.getElementById('editorRedoBtn') as HTMLButtonElement).disabled = false;
  updateHistoryButtons();
  nodeActions.inert = false;
  nodeTextInput.inert = false;
  nodeClassRow.inert = false;
  nodeLevelRow.inert = false;
  nodeAlignRow.inert = false;
  nodeInspectorActions.inert = false;
  destinationRow.inert = false;
  nodeInspectorRemovalPreview.inert = false;
  multiNodeActions.inert = false;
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

document.getElementById('exportAllPathsBtn')!.addEventListener('click', writeAllPathsWithEditsDisabled);

function closeViewOptionsMenu() {
  (document.getElementById('viewOptionsMenu') as HTMLDetailsElement).open = false;
}

document.getElementById('exportAllPathsBtn')!.addEventListener('click', closeViewOptionsMenu);
