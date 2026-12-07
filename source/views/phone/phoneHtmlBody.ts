import type { Edge } from '../../model/editor-types.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import type { Row } from '../../model/phoneHistoryRows.ts';
// import { isViewLimitingEdits } from '../../model/path-view-model.ts';
// import { findUndoDecisionId } from '../../actions/navigation/path-view.ts';
import { findMainParentId, listShownIds } from '../../model/phoneSidePaths.ts';
import { buildRowHtml } from './phoneRowHtml.ts';
import { buildSideAreaHtml } from './phoneSideHtml.ts';
import { buildTopBarHtml } from './phoneTopBarHtml.ts';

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

export function buildPhoneBodyHtml(rows: Row[], edges: Edge[], graph: EditorGraph) {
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
