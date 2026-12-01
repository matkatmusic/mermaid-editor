import { parseEditorGraph } from '../../model/editor-graph-parse.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
// import { codeBox, diagramBox, outputBox, searchInput } from '../../app/dom.ts';
import { codeBox, diagramBox, outputBox, searchClearBtn, searchInput, searchNextBtn, searchPreviousBtn } from '../../app/dom.ts';
import { selectEditorNode } from '../edit/editor-actions.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { moveNodeToViewportCenter } from './decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { showMatchInSourceEditor } from '../../views/editor-drawer/source-lines.ts';
import { isNodeDrawn } from './filtered-route-view.ts';
// import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from '../../model/source-search.ts';
import { NotInDiagramReason, findNoBlockReason, findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from '../../model/source-search.ts';
import type { SearchMatch } from '../../model/source-search.ts';
import { updateSearchControls } from '../../views/header-bar/search-controls.ts';
import { hideNotInDiagramPopup, showNotInDiagramPopup } from '../../views/main-diagram/not-in-diagram-popup.ts';

let searchMatches: SearchMatch[] = [];
let searchIndex = 0;
let searchRunId = 0;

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

async function moveToSearchMatch() {
  const runId = ++searchRunId;
  hideNotInDiagramPopup();
  const match = searchMatches[searchIndex];
  showMatchInSourceEditor(match);
  const { graph, problems } = parseEditorGraph(codeBox.value);
  const hasParseError = problems.length > 0;
  if (hasParseError)
    return;
  // const id = findNodeIdAtMatch(graph, match);
  const id = findNodeIdAtMatch(codeBox.value, graph, match);
  // if (!id)
  //   return;
  if (!id) {
    showNotInDiagramPopup(findNoBlockReason(codeBox.value, match));
    return;
  }
  selectEditorNode(id);
  await render();
  // A newer keypress or cycle click started its own jump while this render awaited; that one wins.
  if (runId !== searchRunId)
    return;
  selectEditorNode(id);
  moveNodeToViewportCenter(outputBox, diagramBox, id);
}

export async function executeSearch() {
  // searchMatches = findSourceMatches(searchInput.value);
  searchMatches = findSourceMatches(codeBox.value, searchInput.value);
  searchIndex = 0;
  // updateSearchControls();
  updateSearchControls(searchMatches.length, searchIndex);
  hideNotInDiagramPopup();
  if (searchMatches.length === 0)
    return;
  // await moveToSearchMatch();
  // const shownIndex = findShownMatchIndex(0, 1);
  const shownIndex = findShownMatchIndex(codeBox.value, searchMatches, 0, 1, isNodeDrawn);
  // if (shownIndex === undefined)
  //   return;
  if (shownIndex === undefined) {
    showNotInDiagramPopup(NotInDiagramReason.HiddenByViewType);
    return;
  }
  searchIndex = shownIndex;
  // updateSearchControls();
  updateSearchControls(searchMatches.length, searchIndex);
  await moveToSearchMatch();
}
searchInput.addEventListener('input', executeSearch);

export function refreshSearchMatches() {
  // searchMatches = findSourceMatches(searchInput.value);
  searchMatches = findSourceMatches(codeBox.value, searchInput.value);
  searchIndex = Math.min(searchIndex, Math.max(searchMatches.length - 1, 0));
  // updateSearchControls();
  updateSearchControls(searchMatches.length, searchIndex);
}

export async function moveSearchSelection(step: 1 | -1) {
  // searchIndex = (searchIndex + step + searchMatches.length) % searchMatches.length;
  // updateSearchControls();
  // await moveToSearchMatch();
  // const shownIndex = findShownMatchIndex(searchIndex + step, step);
  const shownIndex = findShownMatchIndex(codeBox.value, searchMatches, searchIndex + step, step, isNodeDrawn);
  // if (shownIndex === undefined)
  //   return;
  if (shownIndex === undefined) {
    showNotInDiagramPopup(NotInDiagramReason.HiddenByViewType);
    return;
  }
  searchIndex = shownIndex;
  // updateSearchControls();
  updateSearchControls(searchMatches.length, searchIndex);
  await moveToSearchMatch();
}

export function clearSearch() {
  searchInput.value = '';
  searchMatches = [];
  searchIndex = 0;
  searchRunId++;
  hideNotInDiagramPopup();
  // updateSearchControls();
  updateSearchControls(searchMatches.length, searchIndex);
}
searchClearBtn.addEventListener('click', clearSearch);

function selectPreviousSearchMatch() {
  moveSearchSelection(-1);
}
searchPreviousBtn.addEventListener('click', selectPreviousSearchMatch);

function selectNextSearchMatch() {
  moveSearchSelection(1);
}
searchNextBtn.addEventListener('click', selectNextSearchMatch);

function focusSearchOnCmdF(event: KeyboardEvent) {
  // if (!event.metaKey)
  if (!isCommandKeyHeld(event))
    return;
  if (event.key.toLowerCase() !== 'f')
    return;
  if (document.getElementById('code')!.contains(event.target as Node))
    return;
  event.preventDefault();
  searchInput.focus();
  searchInput.select();
}
document.addEventListener('keydown', focusSearchOnCmdF);
