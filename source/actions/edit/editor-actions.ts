// declare const mermaid: any;
declare const mermaid: import('mermaid').Mermaid;
// import { buildSourceWithMetadata, setEditorActionPromise } from '../../model/editor-metadata.ts';
import { buildSourceWithMetadata } from '../../model/editor-metadata.ts';
// import { codeBox, nodeActions, selectedNodeBox } from '../../app/dom.ts';
// import { codeBox, nodeActions, outputBox, selectedNodeBox } from '../../app/dom.ts';
import { codeBox, nodeActions, outputBox, phoneDiagramBox, selectedNodeBox } from '../../app/dom.ts';
import { renderEditorSelection } from '../../views/main-diagram/render-helpers.ts';
import { state } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
import { saveDiagram } from '../file/diagram-save.ts';
// import { buildSourceWithHexagonDecisions } from './editor-parse.ts';
import { renderNodeInspector } from '../../views/inspector/node-inspector.ts';
import { renderSourceLines } from '../../views/editor-drawer/source-lines.ts';
import { refreshSearchMatches } from '../navigation/node-search.ts';
import { updateHistoryButtons } from '../../views/header-bar/history-buttons.ts';
import { commitTypingBurst } from './editor-history.ts';
import { buildSourceWithEmptyTextsNamed } from '../../model/label-code.ts';
import { closeViewWithoutRoute } from '../navigation/filtered-route-view.ts';

declare global {
  interface Window {
    editorActionPromise: Promise<void>;
  }
}

export async function applyEditorSource(source: string, options?: { recordHistory?: boolean }) {
  // Text typed just before this edit is its own undo step.
  await commitTypingBurst();
  if (state.isCollectingEdits) {
    codeBox.value = source;
    return;
  }
  // source = buildSourceWithMetadata(source);
  // source = buildSourceWithMetadata(source, { lastSelectedNodeId: state.selectedEditorNodeId, outputScrollLeft: outputBox.scrollLeft, outputScrollTop: outputBox.scrollTop, mainZoomPercent: state.mainZoomPercent });
  source = buildSourceWithMetadata(source, { lastSelectedNodeId: state.selectedEditorNodeId, outputScrollLeft: outputBox.scrollLeft, outputScrollTop: outputBox.scrollTop, mainZoomPercent: state.mainZoomPercent, phoneViewShown: state.phoneViewShown, drawerFontSizePx: state.drawerFontSizePx, inspectorFontSizePx: state.inspectorFontSizePx });
  // await mermaid.parse(source);
  await mermaid.parse(buildSourceWithEmptyTextsNamed(source));
  codeBox.value = source;
  const recordHistory = options?.recordHistory !== false;
  if (recordHistory) {
    state.editorHistory = state.editorHistory.slice(0, state.editorHistoryIndex + 1);
    state.editorHistory.push(source);
    state.editorHistoryIndex = state.editorHistory.length - 1;
  }
  // // An Undo or a Redo replaces the text: the drawer's own undo must not cross it.
  // else
  //   codeBox.clearUndoHistory();
  // Each write here replaces the text: the drawer's own undo must not cross it.
  codeBox.clearUndoHistory();
  updateHistoryButtons();
  closeViewWithoutRoute();
  await render();
  const hasSaveTarget = !!state.currentName || !!state.openedFileHandle || !!state.loadedPath;
  // if (!hasSaveTarget)
  //   throw new Error('No diagram file is loaded to auto-save into');
  // The save can add subgraph prefixes to the text, so the search below must come after it.
  if (hasSaveTarget)
    await saveDiagram();
  refreshSearchMatches();
  // selectEditorNode(null);
  // selectEditorNode(state.selectedEditorNodeId);
  selectEditorNode(state.selectedEditorNodeId, state.selectedSubgraphId);
  // With no file this opens the save window, so it comes last: the edit is then complete on screen.
  if (!hasSaveTarget)
    await saveDiagram();
}

// Retired by task 87 change: both Q_X{"text"} (diamond) and Q_X{{"text"}} (hexagon) stay valid, so a load changes nothing.
// export async function rewriteDecisionsAsHexagons() {
//   const rewrittenSource = buildSourceWithHexagonDecisions(codeBox.value);
//   const isAlreadyHexagons = rewrittenSource === codeBox.value;
//   if (isAlreadyHexagons)
//     return;
//   await applyEditorSource(rewrittenSource);
// }

function clearFailedAction() {}

export function appendEditorAction(action: () => Promise<void>) {
  // A rejected action must not permanently block every action queued after it.
  setEditorActionPromise(state.editorActionPromise.catch(clearFailedAction).then(action));
}

export function executeEditorAction(action: () => Promise<void>) {
  appendEditorAction(action);
}

// export function selectEditorNode(id: string | null) {
export function selectEditorNode(id: string | null, subgraphId: string | null = null) {
  state.selectedEditorNodeId = id;
  state.selectedSubgraphId = subgraphId;
  // A selected subgraph has no phone path.
  phoneDiagramBox.style.visibility = subgraphId ? 'hidden' : '';
  state.multiSelectedNodeIds = [];
  if (state.advanceAfterDecisionText?.decisionId !== id)
    state.advanceAfterDecisionText = null;
  if (state.focusDestinationAfterTextId !== id)
    state.focusDestinationAfterTextId = null;
  state.pendingRemoval = null;
  nodeActions.classList.remove('removing');
  nodeActions.classList.toggle('open', !!id);
  selectedNodeBox.textContent = id ?? '';
  renderSourceLines();
  renderEditorSelection();
  renderNodeInspector();
}

export function renderRemovalPreview() {
  renderEditorSelection();
  renderNodeInspector();
}

export function setEditorActionPromise(promise: Promise<void>) {
  state.editorActionPromise = promise;
  // (window as any).editorActionPromise = promise;
  window.editorActionPromise = promise;
}

setEditorActionPromise(Promise.resolve());

