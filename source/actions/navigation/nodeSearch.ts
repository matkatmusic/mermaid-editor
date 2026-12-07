import { isCommandKeyHeld } from '../../model/keyNames.ts';
// import { codeBox, diagramBox, outputBox, searchInput } from '../../app/dom.ts';
import { codeBox, diagramBox, outputBox, searchClearBtn, searchInput, searchNextBtn, searchPreviousBtn } from '../../app/dom.ts';
import { selectEditorNode } from '../edit/editor-actions.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { moveNodeToViewportCenter } from './decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { isNodeDrawn } from './filteredRouteViewState.ts';
import { findShownMatchIndex, findSourceMatches } from '../../model/sourceSearch.ts';
import { NotInDiagramReason } from '../../model/not-in-diagram-reason.ts';
import type { SearchMatch } from '../../model/sourceSearch.ts';
import { updateSearchControls } from '../../views/header-bar/searchControls.ts';
import { hideNotInDiagramPopup, openNotInDiagramPopup } from '../../views/main-diagram/notInDiagramPopup.ts';
import { findNodeIdOfSearchMatch } from './nodeSearchMatch.ts';

// let searchMatches: SearchMatch[] = [];
// let searchIndex = 0;
// let searchRunId = 0;
class SearchState {
    private static readonly instance: SearchState = new SearchState();

    public matches: SearchMatch[] = [];
    public index = 0;
    public runId = 0;

    private constructor() {}

    public static getInstance(): SearchState {
        return SearchState.instance;
    }

    // The static block registers the listeners when the module loads, as the top-level calls did.
    static {
        registerSearchListeners();
    }
}

function registerSearchListeners() {
    searchInput.addEventListener('input', executeSearch);
    searchClearBtn.addEventListener('click', clearSearch);
    searchPreviousBtn.addEventListener('click', selectPreviousSearchMatch);
    searchNextBtn.addEventListener('click', selectNextSearchMatch);
    document.addEventListener('keydown', selectSearchInputOnCmdF);
}

async function moveToSearchMatch() {
    const state = SearchState.getInstance();
    const runId = ++state.runId;
    const id = findNodeIdOfSearchMatch(state.matches[state.index]);
    if (!id)
        return;
    selectEditorNode(id);
    await render();
    // A newer keypress or cycle click started its own jump while this render awaited; that one wins.
    if (runId !== state.runId)
        return;
    selectEditorNode(id);
    moveNodeToViewportCenter(outputBox, diagramBox, id);
}

async function moveToShownSearchMatch(startIndex: number, step: 1 | -1) {
    const state = SearchState.getInstance();
    const shownIndex = findShownMatchIndex(codeBox.value, state.matches, startIndex, step, isNodeDrawn);
    if (shownIndex === undefined) {
        openNotInDiagramPopup(NotInDiagramReason.HiddenByViewType);
        return;
    }
    state.index = shownIndex;
    updateSearchControls(state.matches.length, state.index);
    await moveToSearchMatch();
}

export async function executeSearch() {
    const state = SearchState.getInstance();
    state.matches = findSourceMatches(codeBox.value, searchInput.value);
    state.index = 0;
    updateSearchControls(state.matches.length, state.index);
    hideNotInDiagramPopup();
    if (state.matches.length === 0)
        return;
    await moveToShownSearchMatch(0, 1);
}

export function refreshSearchMatches() {
    const state = SearchState.getInstance();
    state.matches = findSourceMatches(codeBox.value, searchInput.value);
    state.index = Math.min(state.index, Math.max(state.matches.length - 1, 0));
    updateSearchControls(state.matches.length, state.index);
}

export async function moveSearchSelection(step: 1 | -1) {
    const state = SearchState.getInstance();
    await moveToShownSearchMatch(state.index + step, step);
}

export function clearSearch() {
    const state = SearchState.getInstance();
    searchInput.value = '';
    state.matches = [];
    state.index = 0;
    state.runId++;
    hideNotInDiagramPopup();
    updateSearchControls(state.matches.length, state.index);
}

function selectPreviousSearchMatch() {
    moveSearchSelection(-1);
}

function selectNextSearchMatch() {
    moveSearchSelection(1);
}

// function focusSearchOnCmdF(event: KeyboardEvent) {
function selectSearchInputOnCmdF(event: KeyboardEvent) {
    const isCommandHeld = isCommandKeyHeld(event);
    if (!isCommandHeld)
        return;
    const isFKey = event.key.toLowerCase() === 'f';
    if (!isFKey)
        return;
    const codeElement = document.getElementById('code')!;
    const isInsideCode = codeElement.contains(event.target as Node);
    if (isInsideCode)
        return;
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
}
