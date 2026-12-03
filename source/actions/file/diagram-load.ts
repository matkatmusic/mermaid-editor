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
import { createDiagramWatcher, setLastSavedDiagramText } from './diagram-save.ts';
import { setViewChoicesFromMetadata } from '../../views/header-bar/view-choices.ts';
import { showPhonePathToSelectedBlock } from '../navigation/decision-nav.ts';

export async function loadDiagram(name: string) {
  const diagramResponse = await fetch('/api/diagrams/' + encodeURIComponent(name));
  // First, so a file that cannot be read throws before the save target changes.
  const text = buildSourceInCurrentFileFormat(await diagramResponse.text());
  if (state.watcher) {
    state.watcher.close();
    state.watcher = null;
  }
  state.loadedPath = diagramResponse.headers.get('X-Diagram-Path');
  setLastSavedDiagramText(text);
  const { metadata } = splitEditorMetadata(text);
  applyTypeMetadata(metadata);
  state.currentName = name;
  // sessionStorage.setItem('loadedDiagram', name);
  sessionStorage.setItem('tabOpenedFile', JSON.stringify({ name }));
  state.openedFileHandle = null;
  // statusBox.textContent = state.loadedPath ?? '';
  statusBox.textContent = '';
  phonePath.length = 0;
  state.filteredRouteView = null;
  codeBox.readOnly = false;
  state.phoneFocusNodeId = null;
  state.phoneFocusUsesDecisionContext = false;
  state.phonePreviewChoiceId = null;
  state.phoneStartNodeId = null;
  state.diagramScale = null;
  state.currentDecisionId = metadata?.lastSelectedNodeId ?? null;
  state.mainZoomPercent = metadata?.mainZoomPercent ?? 100;
  // Before the drawing, because a hidden phone view changes the width of the main view.
  setViewChoicesFromMetadata(metadata);
  codeBox.value = text;
  resetEditorHistory(text);
  await render();
  applyMainZoom(false);
  let graph: EditorGraph | null = null;
  try {
    graph = getEditorGraph();
  }
  catch {
    // render() has already surfaced the validation failure.
  }
  if (metadata) {
    const hasSavedSelection = graph?.nodes.has(metadata.lastSelectedNodeId ?? '');
    if (hasSavedSelection)
      selectEditorNode(metadata.lastSelectedNodeId);
  }
  if (graph)
    applyMainViewport(metadata, graph);
  loadList();
  createDiagramWatcher(name);
  // Last, so a block that no phone path reaches cannot stop the steps above.
  if (graph)
    await showPhonePathToSelectedBlock(graph);
  // await rewriteDecisionsAsHexagons();
}

async function resetEditorToNewDiagram() {
  if (state.watcher) {
    state.watcher.close();
    state.watcher = null;
  }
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
document.getElementById('newBtn')!.addEventListener('click', resetEditorToNewDiagram);

// function loadSelectedDiagram() {
//   loadDiagram(selectBox.value);
// }
// selectBox.addEventListener('change', loadSelectedDiagram);

// The tooltip text is the full file path, and a tooltip cannot be selected.
async function copyLoadedFilePath() {
    await navigator.clipboard.writeText(currentFileName.title);
}
currentFileName.addEventListener('dblclick', copyLoadedFilePath);
copyFilePathBtn.addEventListener('click', copyLoadedFilePath);

function closeFileMenu() {
  (document.getElementById('fileMenu') as HTMLDetailsElement).open = false;
}
document.getElementById('fileMenuItems')!.addEventListener('click', closeFileMenu);
