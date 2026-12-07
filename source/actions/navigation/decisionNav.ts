import type { EditorGraph, EditorNode } from '../../model/editorTypes.ts';
// import { chosenAnswers, phonePath, state } from '../../app/state.ts';
import { getChosenAnswers, getPhonePath, getState } from '../../app/state.ts';
import { diagramBox, nextDecisionBtn, outputBox, phoneDiagramBox, previousDecisionBtn } from '../../app/dom.ts';
import { applyPathHighlight } from '../../views/main-diagram/renderHelpers.ts';
import { setStatus, writeDecisionCounter } from '../../views/header-bar/diagramIo.ts';
import { selectEditorNode } from '../edit/editorActions.ts';
import { render } from '../../views/main-diagram/render.ts';
import { listDecisionNodes } from '../../model/decisionSearch.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { findDrawnDecisionToMoveTo, getGraphOrReportError } from './decisionStep.ts';
import './decisionNavKeys.ts';

function isCurrentDecisionListed(decisions: EditorNode[]): boolean {
    const state = getState();
    for (const node of decisions) {
        const isCurrent = node.id === state.currentDecisionId;
        if (isCurrent)
            return true;
    }
    return false;
}

function findSelectedDecisionId(decisions: EditorNode[]): string | undefined {
    const state = getState();
    for (const node of decisions) {
        const isSelected = node.id === state.selectedEditorNodeId;
        if (isSelected)
            return node.id;
    }
    return undefined;
}

function selectCurrentDecisionIfMissing(decisions: EditorNode[]) {
    const state = getState();
    const hasCurrentDecision = isCurrentDecisionListed(decisions);
    if (hasCurrentDecision)
        return;
    const selectedDecisionId = findSelectedDecisionId(decisions);
    state.currentDecisionId = selectedDecisionId ?? decisions[0].id;
}

function findCurrentDecisionNumber(decisions: EditorNode[]): number {
    const state = getState();
    for (let i = 0; i < decisions.length; i++) {
        const isCurrent = decisions[i].id === state.currentDecisionId;
        if (isCurrent)
            return i + 1;
    }
    return 0;
}

export function updateDecisionCounter(graph: EditorGraph) {
    const state = getState();
    registerDecisionNavListenersOnce();
    const decisions = listDecisionNodes(graph);
    if (decisions.length === 0) {
        state.currentDecisionId = null;
        // decisionCounter.textContent = '0 / 0';
        writeDecisionCounter(0, 0);
        return decisions;
    }
    selectCurrentDecisionIfMissing(decisions);
    const current = findCurrentDecisionNumber(decisions);
    // decisionCounter.textContent = `${current} / ${decisions.length}`;
    writeDecisionCounter(current, decisions.length);
    return decisions;
}

async function selectDecisionInBothViews(decisionId: string, graph: EditorGraph) {
    const state = getState();
    state.currentDecisionId = decisionId;
    state.phoneFocusNodeId = decisionId;
    state.phoneFocusUsesDecisionContext = true;
    state.phonePreviewChoiceId = null;
    selectEditorNode(decisionId);
    updateDecisionCounter(graph);
    await render();
    // A slow render can let another change clobber selection mid-await, so reassert it after.
    selectEditorNode(decisionId);
    updateDecisionCounter(graph);
    moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
}

export async function moveToDecision(step: 1 | -1) {
    const graph = getGraphOrReportError();
    if (!graph)
        return;
    const decisions = updateDecisionCounter(graph);
    if (decisions.length === 0) {
        setStatus('No decisions in this diagram');
        return;
    }
    const decision = findDrawnDecisionToMoveTo(decisions, graph, step);
    if (!decision)
        return;
    await selectDecisionInBothViews(decision.id, graph);
}

function selectPreviousDecision() {
    moveToDecision(-1);
}

function selectNextDecision() {
    moveToDecision(1);
}

function resetChosenPath() {
    const state = getState();
    const chosenAnswers = getChosenAnswers();
    const phonePath = getPhonePath();
    chosenAnswers.clear();
    phonePath.length = 0;
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.phoneStartNodeId = null;
    applyPathHighlight();
    render();
    outputBox.scrollTo({ top: 0, behavior: 'smooth' });
    phoneDiagramBox.querySelector('#phoneHistory')?.scrollTo({ top: 0, behavior: 'smooth' });
}

function registerDecisionNavListenersOnce() {
    if (previousDecisionBtn.dataset.listenersAttached)
        return;
    previousDecisionBtn.dataset.listenersAttached = 'true';
    previousDecisionBtn.addEventListener('click', selectPreviousDecision);
    nextDecisionBtn.addEventListener('click', selectNextDecision);
    document.getElementById('resetBtn')!.addEventListener('click', resetChosenPath);
}
