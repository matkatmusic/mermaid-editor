import { parseEditorGraph } from '../../model/editor-graph-parse.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
// import { codeBox, diagramBox, outputBox, searchInput } from '../../app/dom.ts';
import { codeBox, diagramBox, outputBox, searchClearBtn, searchInput, searchNextBtn, searchPreviousBtn } from '../../app/dom.ts';
import { selectEditorNode } from '../edit/editor-actions.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { moveNodeToViewportCenter } from './decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { selectMatchInSourceEditor } from '../../views/editor-drawer/source-lines.ts';
import { isNodeDrawn } from './filtered-route-view-state.ts';
// import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from '../../model/source-search.ts';
import { NotInDiagramReason, findNoBlockReason, findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from '../../model/source-search.ts';
import type { SearchMatch } from '../../model/source-search.ts';
import { updateSearchControls } from '../../views/header-bar/search-controls.ts';
import { hideNotInDiagramPopup, openNotInDiagramPopup } from '../../views/main-diagram/not-in-diagram-popup.ts';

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

// Retired: the search is now a plain text search of the source editor, so a parse error cannot break it.
// function findMatchingNodes(graph: EditorGraph, query: string) {
//   const matches: EditorNode[] = [];
//   if (query === '')
//     return matches;
//   const needle = query.toLowerCase();
//   for (const node of graph.nodes.values()) {
//     const idMatches = node.id.toLowerCase().includes(needle);
//     const labelMatches = node.label.toLowerCase().includes(needle);
//     const isMatch = idMatches || labelMatches;
//     if (isMatch)
//       matches.push(node);
//   }
//   matches.sort(compareNodesByLine);
//   return matches;
// }

function findNodeIdOfSearchMatch(match: SearchMatch) {
    hideNotInDiagramPopup();
    selectMatchInSourceEditor(match);
    const { graph, problems } = parseEditorGraph(codeBox.value);
    const hasParseError = problems.length > 0;
    if (hasParseError)
        return undefined;
    // const id = findNodeIdAtMatch(graph, match);
    const id = findNodeIdAtMatch(codeBox.value, graph, match);
    if (!id)
        openNotInDiagramPopup(findNoBlockReason(codeBox.value, match));
    return id;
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
