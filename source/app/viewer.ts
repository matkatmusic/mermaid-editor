// import { codeBox } from './dom.ts';
// import { codeBox, errorLog, searchInput } from './dom.ts';
import { codeBox, errorLog, openFileMessage, searchInput } from './dom.ts';
import { loadList } from '../views/header-bar/diagram-io.ts';
import { phonePath, state } from './state.ts';
import { getEditorGraph } from '../model/editor-graph.ts';
import { pendingSaveCount } from '../actions/file/diagram-save-state.ts';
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
import { renderOpenedFile } from '../actions/file/open-file.ts';
// import { listAllPathIds } from '../actions/file/path-export-all.ts';
import '../actions/file/path-export-all.ts';
import { listAllPathIds } from '../model/path-walk.ts';
import { setNodeSize } from '../actions/edit/editor-node-size.ts';
import { findRouteIdsToNode } from '../model/phone-route-search.ts';
import '../actions/edit/editor-events.ts';
import '../actions/edit/editor-multi-node.ts';
import './main-events.ts';
import '../actions/navigation/view-toggles.ts';
import '../actions/navigation/main-zoom.ts';
import '../actions/edit/node-resize.ts';
import '../views/main-diagram/viewport-menu.ts';
import '../views/header-bar/keys-popup.ts';
import '../actions/navigation/filtered-route-view.ts';
import '../actions/navigation/filtered-route-view-clicks.ts';
import '../actions/navigation/filtered-route-view-copy-command.ts';
import '../actions/navigation/source-click.ts';
import { readMainDrawnText } from '../views/main-diagram/main-drawn-text.ts';
import { readPhoneDrawnText } from '../views/phone/phone-drawn-text.ts';
import { installOffscreenArrowHeads } from '../views/main-diagram/offscreen-arrow-heads.ts';
import { registerNodeNameFormatListener } from '../views/inspector/node-inspector-name-check.ts';
import { registerDiagramSaveListeners } from '../actions/file/diagram-save.ts';
import { registerDiagramLoadListeners } from '../actions/file/diagram-load.ts';
import { registerInspectorPositionListeners } from '../views/inspector/node-inspector-focus.ts';
import { registerWalkBackEvents } from '../actions/edit/editor-walk-back-events.ts';
import { addNodeTextEventListeners } from '../actions/edit/editor-node-text-events.ts';
import { addNodeNameEventListeners } from '../actions/edit/editor-node-name-events.ts';
import { registerNodeNoteEvents } from '../actions/edit/editor-node-note-events.ts';
import { registerPhoneChoiceEvents } from '../actions/edit/editor-phone-choice-events.ts';
import { registerEditorEvents } from '../actions/edit/editor-events.ts';
import { installPhoneResizeHandle } from '../views/phone/phone-resize.ts';
import { initKeysPopup } from '../views/header-bar/keys-popup.ts';
import { registerFilteredRouteViewListeners } from '../actions/navigation/filtered-route-view.ts';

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
// A module registers no listener from these functions by itself: the page entry calls each one once.
function registerPageListeners() {
    installOffscreenArrowHeads();
    registerNodeNameFormatListener();
    registerDiagramSaveListeners();
    registerDiagramLoadListeners();
    registerInspectorPositionListeners();
    registerWalkBackEvents();
    addNodeTextEventListeners();
    addNodeNameEventListeners();
    registerNodeNoteEvents();
    registerPhoneChoiceEvents();
    registerEditorEvents();
    installPhoneResizeHandle();
    initKeysPopup();
    registerFilteredRouteViewListeners();
}
function main() {
    registerPageListeners();
    applyMainZoom(false);
    loadLastOpened();
    Object.assign(window, { render, loadDiagram, renderOpenedFile, codeBox, getNodeId, selectEditorNode, addQuestionAfter, addBlockAfter, removeQuestion, removeBlock, addChoice, removeChoices, applyEditorUndo, applyEditorRedo, insertStaticBefore, insertDecisionBefore, insertDecisionWithTwoChoicesBefore, listAllPathIds, setNodeSize, findRouteIdsToNode, state, phonePath, errorLog, searchInput, getEditorGraph, readMainDrawnText, readPhoneDrawnText });
    // A getter, because the count changes.
    Object.defineProperty(window, 'pendingSaveCount', { get: () => pendingSaveCount });
}
if (import.meta.main) {
    main();
}
