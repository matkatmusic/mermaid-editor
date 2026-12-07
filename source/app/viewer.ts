// import { codeBox } from './dom.ts';
// import { codeBox, errorLog, searchInput } from './dom.ts';
import { codeBox, errorLog, openFileMessage, searchInput } from './dom.ts';
import { loadList } from '../views/header-bar/diagramIo.ts';
// import { phonePath, state } from './state.ts';
import { getPhonePath, getState } from './state.ts';
import { getEditorGraph } from '../model/editorGraph.ts';
import { DiagramSaveState } from '../actions/file/diagramSaveState.ts';
import { getNodeId } from '../views/main-diagram/renderHelpers.ts';
import { selectEditorNode } from '../actions/edit/editorActions.ts';
import { addQuestionAfter, addBlockAfter, addChoice } from '../actions/edit/editorAdd.ts';
// import { insertStaticBefore, insertDecisionBefore } from '../actions/edit/editorInsertBefore.ts';
import { insertStaticBefore, insertDecisionBefore, insertDecisionWithTwoChoicesBefore } from '../actions/edit/editorInsertBefore.ts';
// import { removeBlock, removeChoice, removeChoices } from '../actions/edit/editorRemove.ts';
import { removeBlock, removeChoices } from '../actions/edit/editorRemove.ts';
import { removeQuestion } from '../actions/edit/editorRemoveQuestion.ts';
// import { applyEditorRedo, applyEditorUndo } from '../actions/edit/editor-history.ts';
import { applyEditorRedo, applyEditorUndo, resetEditorHistory } from '../actions/edit/editorHistory.ts';
import { applyMainZoom } from '../views/main-diagram/zoom.ts';
import { loadDiagram } from '../actions/file/diagramLoad.ts';
import { render } from '../views/main-diagram/render.ts';
import { renderOpenedFile } from '../actions/file/openFile.ts';
// import { listAllPathIds } from '../actions/file/pathExportAll.ts';
// import '../actions/file/pathExportAll.ts';
import { listAllPathIds } from '../model/pathWalk.ts';
import { setNodeSize } from '../actions/edit/editorNodeSize.ts';
import { findRouteIdsToNode } from '../model/phoneRouteSearch.ts';
import '../actions/edit/editorEvents.ts';
import '../actions/edit/editorMultiNode.ts';
import './mainEvents.ts';
// import '../actions/navigation/viewToggles.ts';
import { initViewToggleListeners } from '../actions/navigation/viewToggles.ts';
// import '../actions/navigation/mainZoom.ts';
import { initMainZoomListeners } from '../actions/navigation/mainZoom.ts';
import '../actions/edit/nodeResize.ts';
import '../views/main-diagram/viewportMenu.ts';
import '../views/header-bar/keysPopup.ts';
import '../actions/navigation/filteredRouteView.ts';
// import '../actions/navigation/filteredRouteViewClicks.ts';
import '../actions/navigation/filteredRouteViewCopyCommand.ts';
import '../actions/navigation/sourceClick.ts';
import { readMainDrawnText } from '../views/main-diagram/mainDrawnText.ts';
import { readPhoneDrawnText } from '../views/phone/phoneDrawnText.ts';
import { registerPageListeners } from './pageListeners.ts';

// render();
// loadList();
// applyMainZoom(false);
// loadDiagram(sessionStorage.getItem('loadedDiagram') ?? 'accountability.mmd');
// function showOpenFileMessage() {
function renderOpenFileMessage() {
    // No file is loaded, so the Editor Drawer holds no sample text.
    codeBox.value = '';
    resetEditorHistory('');
    openFileMessage.hidden = false;
    loadList();
}
async function loadPreviousDiagram(name: string) {
    const diagramResponse = await fetch('/api/diagrams/' + encodeURIComponent(name));
    if (diagramResponse.status === 404)
        return renderOpenFileMessage();
    return loadDiagram(name);
}
// Returns true when the tab file path decided what to show.
async function loadTabOpenedPath(path: string) {
    const tabFileResponse = await fetch('/api/opened-file?path=' + encodeURIComponent(path));
    // A file that is gone is not replaced by a different file.
    if (tabFileResponse.status === 404) {
        renderOpenFileMessage();
        return true;
    }
    if (tabFileResponse.ok) {
        renderOpenedFile(path, await tabFileResponse.text());
        return true;
    }
    return false;
}
async function loadServerLastOpened() {
    const response = await fetch('/api/last-opened');
    if (response.status === 204)
        return loadDiagram('accountability.mmd');
    if (response.status === 404)
        return renderOpenFileMessage();
    // const saved = await response.json();
    const saved: { name?: string; path: string; text: string } = await response.json();
    if (saved.name)
    // return loadDiagram(saved.name);
        return loadPreviousDiagram(saved.name);
    renderOpenedFile(saved.path, saved.text);
}
async function loadLastOpened() {
    // A reloaded tab keeps the file it had; only a tab with no history asks the server for the last opened file.
    // const tabOpenedFile = JSON.parse(sessionStorage.getItem('tabOpenedFile') ?? 'null');
    const tabOpenedFile: { name?: string; path?: string } | null = JSON.parse(sessionStorage.getItem('tabOpenedFile') ?? 'null');
    if (tabOpenedFile?.name)
    // return loadDiagram(tabOpenedFile.name);
        return loadPreviousDiagram(tabOpenedFile.name);
    if (tabOpenedFile?.path) {
        const tabPathDecided = await loadTabOpenedPath(tabOpenedFile.path);
        if (tabPathDecided)
            return;
    }
    return loadServerLastOpened();
}
// loadLastOpened();

// Object.assign(window, { render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode });
// viewer.js is built in its own scope: only these names are on the page, for the tests.
// Object.assign(window, { render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph });
// Object.assign(window, { render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
// Object.assign(window, { render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
// Object.assign(window, { render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, insertDecisionWithTwoChoicesBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
// A getter, because the count changes.
// Object.defineProperty(window, 'pendingSaveCount', { get: () => pendingSaveCount });
function main() {
    initViewToggleListeners();
    initMainZoomListeners();
    registerPageListeners();
    applyMainZoom(false);
    loadLastOpened();
    const state = getState();
    const phonePath = getPhonePath();
    Object.assign(window,{ render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, insertDecisionWithTwoChoicesBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
    // A getter, because the count changes.
    Object.defineProperty(window, 'pendingSaveCount', { get: () => DiagramSaveState.getInstance().pendingSaveCount });
}
if (import.meta.main) {
    main();
}
