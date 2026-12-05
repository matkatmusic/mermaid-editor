import { codeBox, phoneDiagramBox } from '../../app/dom.ts';
import './phone-resize.ts';
// import type { Edge } from '../../app/dom.ts';
import type { Edge } from '../../model/editor-types.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import { phonePath, state } from '../../app/state.ts';
// import { isPhoneAwaitingStartNode, isPhoneShowingHistory, type Row } from './phone-render.ts';
// import { findRoots, isPhoneAwaitingStartNode, isPhoneShowingHistory, type Row } from '../../model/phone-render.ts';
import { isPhoneAwaitingStartNode, isPhoneShowingHistory } from '../../model/phone-render.ts';
import { buildRows } from '../../model/phone-rows.ts';
import type { Row } from '../../model/phone-history-rows.ts';
// import { isViewLimitingEdits } from '../../model/path-view-model.ts';
// import { findUndoDecisionId } from '../../actions/navigation/path-view.ts';
import { findMainParentId, listShownIds } from '../../model/phone-side-paths.ts';
import { refreshPhoneClassIndex } from './phone-node-appearance.ts';
import { buildRowHtml } from './phone-row-html.ts';
import { buildSideAreaHtml } from './phone-side-html.ts';
import { buildTopBarHtml } from './phone-top-bar-html.ts';

// The clicked node keeps its animated border this long; matches the CSS animation.
function getPhoneClickedBorderMs() {
    return 3000;
}

// Capture phase and stopPropagation: the click on the copy button only copies.
async function copyPhoneNodeName(event: Event) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-copy-name]');
    if (!button)
        return;
    event.stopPropagation();
    await navigator.clipboard.writeText(button.dataset.copyName!);
}

// The same listener function and capture flag add only one listener, however often this runs.
function registerPhoneNodeNameCopy() {
    phoneDiagramBox.addEventListener('click', copyPhoneNodeName, true);
}

function renderPhoneStartPrompt(edges: Edge[], graph: EditorGraph) {
    // phoneDiagramBox.innerHTML = '<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>';
    // phoneDiagramBox.innerHTML = `${buildTopBarHtml(graph, 0)}<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>`;
    phoneDiagramBox.innerHTML = `${buildTopBarHtml(edges, graph, 0)}<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>`;
}

function scanRowStatuses(rows: Row[]) {
    let lastPastIndex = -1;
    let hasOpenQuestion = false;
    for (let i = 0; i < rows.length; i++) {
        const isPast = rows[i].status === 'past';
        if (isPast)
            lastPastIndex = i;
        const isOpenQuestion = rows[i].status === 'active';
        if (isOpenQuestion)
            hasOpenQuestion = true;
    }
    return { lastPastIndex, hasOpenQuestion };
}

function findFirstOpenQuestionIndex(rows: Row[]) {
    for (let i = 0; i < rows.length; i++) {
        const isOpenQuestion = rows[i].status === 'active';
        if (isOpenQuestion)
            return i;
    }
    return -1;
}

function buildRowWithSideAreaHtml(rows: Row[], i: number, isMasked: boolean, shownIds: Set<string>, edges: Edge[], graph: EditorGraph) {
    const html = buildRowHtml(rows[i], graph, edges, isMasked);
    // target.push(html);
    const mainParentId = findMainParentId(rows[i - 1], rows[i].id);
    // target.push(buildSideAreaHtml(rows[i].id, mainParentId, shownIds, edges, graph) + html);
    const isPastDecision = isMasked && rows[i].status !== 'block';
    return buildSideAreaHtml(rows[i].id, mainParentId, shownIds, edges, graph, isPastDecision) + html;
}

// Before the first answer, the footer starts at the open question, so every node above it is history.
function findFirstFixedIndex(rows: Row[], lastPastIndex: number) {
    if (lastPastIndex < 0)
        return findFirstOpenQuestionIndex(rows);
    return lastPastIndex + 1;
}

function buildPhoneRowParts(rows: Row[], edges: Edge[], graph: EditorGraph, lastPastIndex: number, hasOpenQuestion: boolean) {
    // A finished path has no open question, so everything scrolls.
    const historyParts: string[] = [];
    const footerParts: string[] = [];
    const shownIds = listShownIds(rows);
    const firstFixedIndex = findFirstFixedIndex(rows, lastPastIndex);
    for (let i = 0; i < rows.length; i++) {
        const isMasked = i <= lastPastIndex;
        // const isAfterLastAnswer = i > lastPastIndex;
        const isAfterLastAnswer = i >= firstFixedIndex;
        const isFixedInPlace = isAfterLastAnswer ? hasOpenQuestion : false;
        const target = isFixedInPlace ? footerParts : historyParts;
        target.push(buildRowWithSideAreaHtml(rows, i, isMasked, shownIds, edges, graph));
    }
    return { historyParts, footerParts };
}

function buildPhoneBodyHtml(rows: Row[], edges: Edge[], graph: EditorGraph) {
    const { lastPastIndex, hasOpenQuestion } = scanRowStatuses(rows);
    const { historyParts, footerParts } = buildPhoneRowParts(rows, edges, graph, lastPastIndex, hasOpenQuestion);
    const hasFixedRows = footerParts.length > 0;
    if (lastPastIndex >= 0) {
        if (hasFixedRows)
            footerParts.unshift('<hr class="phone-separator">');
    }
    // const hasAnswer = phonePath.length > 0;
    // const topBar = hasAnswer ? '<div id="phoneTopBar"><button type="button" class="phone-undo" data-undo>&#8630; Undo</button><button type="button" class="phone-undo" data-reset-decisions>Reset decisions</button><button type="button" class="phone-undo" data-write-path>Write path</button></div>' : '';
    // A view that limits edits keeps the bar on screen, greyed out, while its route has no answer.
    // const isBarShown = hasAnswer || isViewLimitingEdits(state.pathView);
    // const disabledAttribute = hasAnswer ? '' : ' disabled';
    // const topBar = isBarShown ? `<div id="phoneTopBar"><button type="button" class="phone-undo" data-undo${disabledAttribute}>&#8630; Undo</button><button type="button" class="phone-undo" data-reset-decisions${disabledAttribute}>Reset decisions</button><button type="button" class="phone-undo" data-write-path${disabledAttribute}>Write path</button></div>` : '';
    // const topBar = buildTopBarHtml(graph, rows.length);
    const topBar = buildTopBarHtml(edges, graph, rows.length);
    return `${topBar}<div id="phoneHistory">${historyParts.join('')}</div><div id="phoneFooter">${footerParts.join('')}</div>`;
}

function applyScrollToBottom(selector: string) {
    const box = phoneDiagramBox.querySelector<HTMLElement>(selector);
    if (box)
        box.scrollTop = box.scrollHeight;
}

function markRecentlyClickedPhoneNode() {
    const hasClickedNode = state.phoneClickedNodeId !== null;
    if (!hasClickedNode)
        return;
    const isClickRecent = Date.now() - state.phoneClickedAtMs < getPhoneClickedBorderMs();
    if (!isClickRecent)
        return;
    const clickedEl = phoneDiagramBox.querySelector(`[data-node-id="${state.phoneClickedNodeId}"]`);
    if (clickedEl)
        clickedEl.classList.add('phone-clicked');
}

function isStartPromptShown(edges: Edge[], graph: EditorGraph) {
    // if (isPhoneShowingHistory()) {
    const isHistoryShown = isPhoneShowingHistory(state);
    if (!isHistoryShown)
        return false;
    // if (isPhoneAwaitingStartNode(edges)) {
    // if (isPhoneAwaitingStartNode(edges, phonePath, state.phoneStartNodeId)) {
    return isPhoneAwaitingStartNode(edges, graph, phonePath, state.phoneStartNodeId);
}

export function renderPhone(edges: Edge[], graph: EditorGraph) {
    registerPhoneNodeNameCopy();
    refreshPhoneClassIndex(codeBox.value);
    const isStartPromptNeeded = isStartPromptShown(edges, graph);
    if (isStartPromptNeeded) {
        renderPhoneStartPrompt(edges, graph);
        return;
    }
    const rows = buildRows(edges, graph);
    phoneDiagramBox.innerHTML = buildPhoneBodyHtml(rows, edges, graph);
    applyScrollToBottom('#phoneHistory');
    applyScrollToBottom('#phoneFooter');
    markRecentlyClickedPhoneNode();
}
