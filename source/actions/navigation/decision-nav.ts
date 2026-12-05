import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { chosenAnswers, phonePath, state } from '../../app/state.ts';
import { diagramBox, nextDecisionBtn, outputBox, phoneDiagramBox, previousDecisionBtn } from '../../app/dom.ts';
import { applyPathHighlight, reportEditorValidationError } from '../../views/main-diagram/render-helpers.ts';
import { setStatus, writeDecisionCounter } from '../../views/header-bar/diagram-io.ts';
import { selectEditorNode } from '../edit/editor-actions.ts';
import { render } from '../../views/main-diagram/render.ts';
import { listDecisionNodes } from '../../model/decision-search.ts';
import { isNodeDrawn } from './filtered-route-view-state.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import './decision-nav-keys.ts';

function isCurrentDecisionListed(decisions: EditorNode[]): boolean {
    for (const node of decisions) {
        const isCurrent = node.id === state.currentDecisionId;
        if (isCurrent)
            return true;
    }
    return false;
}

function findSelectedDecisionId(decisions: EditorNode[]): string | undefined {
    for (const node of decisions) {
        const isSelected = node.id === state.selectedEditorNodeId;
        if (isSelected)
            return node.id;
    }
    return undefined;
}

function selectCurrentDecisionIfMissing(decisions: EditorNode[]) {
    const hasCurrentDecision = isCurrentDecisionListed(decisions);
    if (hasCurrentDecision)
        return;
    const selectedDecisionId = findSelectedDecisionId(decisions);
    state.currentDecisionId = selectedDecisionId ?? decisions[0].id;
}

function findCurrentDecisionNumber(decisions: EditorNode[]): number {
    for (let i = 0; i < decisions.length; i++) {
        const isCurrent = decisions[i].id === state.currentDecisionId;
        if (isCurrent)
            return i + 1;
    }
    return 0;
}

export function updateDecisionCounter(graph: EditorGraph) {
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

function getGraphOrReportError(): EditorGraph | null {
    try {
        return getEditorGraph();
    }
    catch (error) {
        reportEditorValidationError(error);
        return null;
    }
}

function findAnchorIndex(decisions: EditorNode[], graph: EditorGraph): number {
    const selected = graph.nodes.get(state.selectedEditorNodeId ?? '');
    // const nearest = selected ? findNearestDecision(selected.id, step, graph) : undefined;
    const anchorId = selected?.kind === 'question' ? selected.id : state.currentDecisionId;
    for (let i = 0; i < decisions.length; i++) {
        const isAnchor = decisions[i].id === anchorId;
        if (isAnchor)
            return i;
    }
    return -1;
}

function findNextDrawnDecisionIndex(decisions: EditorNode[], startIndex: number, step: 1 | -1): number {
    // const nextIndex = (currentIndex + step + decisions.length) % decisions.length;
    // const decision = decisions[nextIndex];
    // A view leaves some decisions out; the buttons skip them.
    let nextIndex = startIndex;
    for (let tried = 0; tried < decisions.length; tried++) {
        nextIndex = (nextIndex + step + decisions.length) % decisions.length;
        const isDrawn = isNodeDrawn(decisions[nextIndex].id);
        if (isDrawn)
            break;
    }
    return nextIndex;
}

function findDrawnDecisionToMoveTo(decisions: EditorNode[], graph: EditorGraph, step: 1 | -1): EditorNode | undefined {
    const anchorIndex = findAnchorIndex(decisions, graph);
    const nextIndex = findNextDrawnDecisionIndex(decisions, anchorIndex, step);
    const decision = decisions[nextIndex];
    const isDecisionDrawn = isNodeDrawn(decision.id);
    if (isDecisionDrawn)
        return decision;
    return undefined;
}

async function selectDecisionInBothViews(decisionId: string, graph: EditorGraph) {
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
previousDecisionBtn.addEventListener('click', selectPreviousDecision);

function selectNextDecision() {
    moveToDecision(1);
}
nextDecisionBtn.addEventListener('click', selectNextDecision);

function resetChosenPath() {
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
document.getElementById('resetBtn')!.addEventListener('click', resetChosenPath);
