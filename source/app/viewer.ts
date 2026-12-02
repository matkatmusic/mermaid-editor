// import { codeBox } from './dom.ts';
// import { codeBox, errorLog, searchInput } from './dom.ts';
import { codeBox, errorLog, openFileMessage, searchInput } from './dom.ts';
import { loadList } from '../views/header-bar/diagram-io.ts';
import { phonePath, state } from './state.ts';
import { getEditorGraph } from '../model/editor-graph.ts';
import { pendingSaveCount } from '../actions/file/diagram-save.ts';
import { getNodeId } from '../views/main-diagram/render-helpers.ts';
import { selectEditorNode } from '../actions/edit/editor-actions.ts';
import { addQuestionAfter, addBlockAfter, addChoice } from '../actions/edit/editor-add.ts';
// import { insertStaticBefore, insertDecisionBefore } from '../actions/edit/editor-insert-before.ts';
import { insertStaticBefore, insertDecisionBefore, insertDecisionWithTwoChoicesBefore } from '../actions/edit/editor-insert-before.ts';
// import { removeBlock, removeChoice, removeChoices } from '../actions/edit/editor-remove.ts';
import { removeBlock, removeChoices } from '../actions/edit/editor-remove.ts';
import { removeQuestion } from '../actions/edit/editor-remove-question.ts';
// import { applyEditorRedo, applyEditorUndo } from '../actions/edit/editor-history.ts';
import { applyEditorRedo, applyEditorUndo, resetEditorHistory } from '../actions/edit/editor-history.ts';
import { applyMainZoom } from '../views/main-diagram/zoom.ts';
import { loadDiagram } from '../actions/file/diagram-load.ts';
import { render } from '../views/main-diagram/render.ts';
import { showOpenedFile } from '../actions/file/open-file.ts';
// import { listAllPathIds } from '../actions/file/path-export-all.ts';
import '../actions/file/path-export-all.ts';
import { listAllPathIds } from '../model/filtered-route-view-model.ts';
import { setNodeSize } from '../actions/edit/editor-node-size.ts';
import { findRouteIdsToNode } from '../model/phone-render.ts';
import '../actions/edit/editor-events.ts';
import '../actions/edit/editor-multi-node.ts';
import './main-events.ts';
import '../actions/navigation/view-toggles.ts';
import '../actions/navigation/main-zoom.ts';
import '../actions/edit/node-resize.ts';
import '../views/main-diagram/viewport-menu.ts';
import '../views/header-bar/keys-popup.ts';
import '../actions/navigation/filtered-route-view.ts';
import '../actions/navigation/source-click.ts';
import { readMainDrawnText } from '../views/main-diagram/main-drawn-text.ts';
import { readPhoneDrawnText } from '../views/phone/phone-drawn-text.ts';

// render();
// loadList();
applyMainZoom(false);
// loadDiagram(sessionStorage.getItem('loadedDiagram') ?? 'accountability.mmd');
function showOpenFileMessage() {
  // No file is loaded, so the Editor Drawer holds no sample text.
  codeBox.value = '';
  resetEditorHistory('');
  openFileMessage.hidden = false;
  loadList();
}
async function loadPreviousDiagram(name: string) {
  const diagramResponse = await fetch('/api/diagrams/' + encodeURIComponent(name));
  if (diagramResponse.status === 404)
    return showOpenFileMessage();
  return loadDiagram(name);
}
async function loadLastOpened() {
  // A reloaded tab keeps the file it had; only a tab with no history asks the server for the last opened file.
  // const tabOpenedFile = JSON.parse(sessionStorage.getItem('tabOpenedFile') ?? 'null');
  const tabOpenedFile: { name?: string; path?: string } | null = JSON.parse(sessionStorage.getItem('tabOpenedFile') ?? 'null');
  if (tabOpenedFile?.name)
    // return loadDiagram(tabOpenedFile.name);
    return loadPreviousDiagram(tabOpenedFile.name);
  if (tabOpenedFile?.path) {
    const tabFileResponse = await fetch('/api/opened-file?path=' + encodeURIComponent(tabOpenedFile.path));
    // A file that is gone is not replaced by a different file.
    if (tabFileResponse.status === 404)
      return showOpenFileMessage();
    if (tabFileResponse.ok)
      return showOpenedFile(tabOpenedFile.path, await tabFileResponse.text());
  }
  const response = await fetch('/api/last-opened');
  if (response.status === 204)
    return loadDiagram('accountability.mmd');
  if (response.status === 404)
    return showOpenFileMessage();
  // const saved = await response.json();
  const saved: { name?: string; path: string; text: string } = await response.json();
  if (saved.name)
    // return loadDiagram(saved.name);
    return loadPreviousDiagram(saved.name);
  showOpenedFile(saved.path, saved.text);
}
loadLastOpened();

// Object.assign(window, { render, loadDiagram, showOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode });
// viewer.js is built in its own scope: only these names are on the page, for the tests.
// Object.assign(window, { render, loadDiagram, showOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph });
// Object.assign(window, { render, loadDiagram, showOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
// Object.assign(window, { render, loadDiagram, showOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
Object.assign(window, { render, loadDiagram, showOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, insertDecisionWithTwoChoicesBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
// A getter, because the count changes.
Object.defineProperty(window, 'pendingSaveCount', { get: () => pendingSaveCount });
