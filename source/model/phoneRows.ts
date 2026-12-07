// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editorTypes.ts';
import type { EditorGraph, EditorNodeKind } from './editorTypes.ts';
// import { state } from '../app/state.ts';
// import { phonePath, state } from '../app/state.ts';
import { getPhonePath, getState } from '../app/state.ts';
import { findSiblingIds, getSliceIds } from './graphSlice.ts';
import { buildHistoryRows, type Row } from './phoneHistoryRows.ts';

function buildQuestionRow(id: string, ids: string[], activeId: string, leadChosenId: string | undefined, leadDeclinedIds: string[]): Row | undefined {
    const isActive = id === activeId;
    if (isActive)
        return { status: 'active', id };
    const isLeadQuestion = id === ids[0];
    const hasLeadChoice = leadChosenId !== undefined;
    const isAnsweredLeadQuestion = isLeadQuestion && hasLeadChoice;
    if (isAnsweredLeadQuestion)
        return { status: 'past', id, chosenChoiceId: leadChosenId!, declinedChoiceIds: leadDeclinedIds };
    return undefined;
}

function buildRowForNode(id: string, kind: EditorNodeKind | undefined, ids: string[], activeId: string, leadChosenId: string | undefined, leadDeclinedIds: string[]): Row | undefined {
    const isBlock = kind === 'block';
    if (isBlock)
        return { status: 'block', id };
    const isQuestion = kind === 'question';
    if (isQuestion)
        return buildQuestionRow(id, ids, activeId, leadChosenId, leadDeclinedIds);
    return undefined;
}

function buildRowsFromIdSequence(ids: string[], graph: EditorGraph, activeId: string, leadChosenId: string | undefined, leadDeclinedIds: string[]): Row[] {
    const rows: Row[] = [];
    const seen = new Set<string>();
    for (const id of ids) {
        const alreadySeen = seen.has(id);
        if (alreadySeen)
            continue;
        seen.add(id);
        const kind = graph.nodes.get(id)?.kind;
        const row = buildRowForNode(id, kind, ids, activeId, leadChosenId, leadDeclinedIds);
        if (row)
            rows.push(row);
    }
    return rows;
}

function findLastEarlierQuestionId(ids: string[], graph: EditorGraph): string | undefined {
    const reversedIds = [...ids].reverse();
    for (const id of reversedIds) {
        const isQuestion = graph.nodes.get(id)?.kind === 'question';
        const isLeadQuestion = id === ids[0];
        const isEarlierQuestion = isQuestion && !isLeadQuestion;
        if (isEarlierQuestion)
            return id;
    }
    return undefined;
}

// Previews a main-view-clicked decision on the phone: masked lead-in, open focus, nothing revert-clickable.
function buildFocusRows(edges: Edge[], graph: EditorGraph, focusNodeId: string): Row[] {
    const state = getState();
    const phonePath = getPhonePath();
    // const ids = sliceIds(edges);
    // const siblings = siblingIds(ids, edges);
    const ids = getSliceIds(edges, state, phonePath);
    const siblings = findSiblingIds(ids, edges, state, phonePath);
    return buildRowsFromIdSequence(ids, graph, focusNodeId, ids[1], siblings);
}

function buildPreviewRows(edges: Edge[], graph: EditorGraph): Row[] {
    const state = getState();
    const phonePath = getPhonePath();
    // const ids = sliceIds(edges);
    // const siblings = siblingIds(ids, edges);
    const ids = getSliceIds(edges, state, phonePath);
    const siblings = findSiblingIds(ids, edges, state, phonePath);
    const activeId = findLastEarlierQuestionId(ids, graph);
    return buildRowsFromIdSequence(ids, graph, activeId ?? ids[0], ids[1], siblings);
}

export function buildRows(edges: Edge[], graph: EditorGraph): Row[] {
    const state = getState();
    const phonePath = getPhonePath();
    const hasFocusedDecision = !state.functionsOnly && state.phoneFocusUsesDecisionContext && !!state.phoneFocusNodeId;
    if (hasFocusedDecision)
        return buildFocusRows(edges, graph, state.phoneFocusNodeId!);
    const hasPreviewChoice = !state.functionsOnly && !!state.phonePreviewChoiceId;
    if (hasPreviewChoice)
        return buildPreviewRows(edges, graph);
    // return buildHistoryRows(edges, graph);
    return buildHistoryRows(edges, graph, phonePath, state.phoneStartNodeId);
}
