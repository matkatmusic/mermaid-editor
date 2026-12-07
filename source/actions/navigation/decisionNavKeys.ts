// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { codeBox, diagramBox, isDiagramViewTarget, isTextBoxTarget, nextDecisionBtn, outputBox, previousDecisionBtn } from '../../app/dom.ts';
import { parseEditorGraph } from '../../model/editorGraphParse.ts';
import { blockMoveWhileNodeNameIsInvalid } from '../edit/editorRename.ts';
import { saveEditorViewState } from '../file/editorViewState.ts';
import { selectEditorNode } from '../edit/editorActions.ts';
import { isNodeDrawn } from './filteredRouteViewState.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

function isArrowKeyEvent(event: KeyboardEvent): boolean {
    const isArrowUp = event.key === 'ArrowUp';
    const isArrowDown = event.key === 'ArrowDown';
    const isArrowKey = isArrowUp || isArrowDown;
    return isArrowKey;
}

function getSelectedIdForArrowKey(event: KeyboardEvent): string | null {
    const isArrowKey = isArrowKeyEvent(event);
    if (!isArrowKey)
        return null;
    const isDiagramTarget = isDiagramViewTarget(event.target);
    if (!isDiagramTarget)
        return null;
    const state = getState();
    const selectedId = state.selectedEditorNodeId;
    if (!selectedId)
        return null;
    const isMoveRefused = blockMoveWhileNodeNameIsInvalid();
    if (isMoveRefused)
        return null;
    return selectedId;
}

function findDrawnNeighborId(selectedId: string, isArrowDown: boolean): string | null {
    const { graph, problems } = parseEditorGraph(codeBox.value);
    if (problems.length)
        throw new Error(problems.join('; '));
    // const neighborEdge = isArrowDown
    //   ? graph.edges.find((edge) => edge.from === selectedId)
    //   : graph.edges.find((edge) => edge.to === selectedId);
    // A view leaves some blocks out; the arrow keys skip them.
    for (const edge of graph.edges) {
        const neighborId = isArrowDown ? edge.to : edge.from;
        const anchorId = isArrowDown ? edge.from : edge.to;
        const isAnchorSelected = anchorId === selectedId;
        const isNeighborDrawn = isNodeDrawn(neighborId);
        const isStep = isAnchorSelected && isNeighborDrawn;
        if (isStep)
            return neighborId;
    }
    return null;
}

function selectNeighborNodeOnArrowKey(event: KeyboardEvent) {
    const selectedId = getSelectedIdForArrowKey(event);
    if (!selectedId)
        return;
    const isArrowDown = event.key === 'ArrowDown';
    const neighborId = findDrawnNeighborId(selectedId, isArrowDown);
    if (!neighborId)
        return;
    event.preventDefault();
    selectEditorNode(neighborId);
    moveNodeToViewportCenter(outputBox, diagramBox, neighborId);
    saveEditorViewState();
}

function moveToQuestionOnAngleBracket(event: KeyboardEvent) {
    const isNext = event.key === '>';
    const isPrevious = event.key === '<';
    const isAngleBracket = isNext || isPrevious;
    if (!isAngleBracket)
        return;
    const isTypingInTextBox = isTextBoxTarget(event.target);
    if (isTypingInTextBox)
        return;
    event.preventDefault();
    if (isNext)
        nextDecisionBtn.click();
    else
        previousDecisionBtn.click();
}

export function initDecisionNavKeyListeners() {
    document.addEventListener('keydown', selectNeighborNodeOnArrowKey);
    document.addEventListener('keydown', moveToQuestionOnAngleBracket);
}
