import { codeBox, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
import { selectEditorNode } from './editor-actions.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { phonePath, state } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { findAnswersLeadingTo, isPhoneShowingHistory, selectPhonePathToNode } from '../../model/phone-render.ts';
import { isPhoneShowingHistory } from '../../model/phone-render.ts';
import { findAnswersLeadingTo } from '../navigation/phone-path-selection.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { findParentNodeId } from '../../model/graph-slice.ts';
// import { writeChosenPath } from '../../model/path-export.ts';
import { writeChosenPath } from '../file/path-write.ts';
import { executePhoneTapInFilteredRouteView } from '../navigation/filtered-route-view-phone-tap.ts';
import { isNodeDrawn } from '../navigation/filtered-route-view-state.ts';

function findPhoneChoiceButton(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    return clickedElement.closest<HTMLButtonElement>('button[data-choose], button[data-revert], button[data-undo], button[data-reset-decisions], button[data-write-path]');
}
async function executeFilteredRouteViewTap(target: HTMLButtonElement) {
    if (!state.filteredRouteView)
        return false;
    const isHandled = await executePhoneTapInFilteredRouteView(target);
    return isHandled;
}
function executeResetDecisionsTap(target: HTMLButtonElement) {
    const isResetDecisions = target.dataset.resetDecisions !== undefined;
    if (isResetDecisions)
        document.getElementById('resetBtn')!.click();
    return isResetDecisions;
}
async function executePhoneButtonSpecialCase(target: HTMLButtonElement) {
    const isWritePath = target.dataset.writePath !== undefined;
    if (isWritePath) {
        await writeChosenPath();
        return true;
    }
    const isFilteredRouteViewTapHandled = await executeFilteredRouteViewTap(target);
    if (isFilteredRouteViewTapHandled)
        return true;
    return executeResetDecisionsTap(target);
}
function appendChosenAnswerToPhonePath(choiceId: string) {
    // A main-view jump shows a decision off the phone's path; rebuild the path so the history walk reaches it.
    // const isShowingHistory = isPhoneShowingHistory();
    const isShowingHistory = isPhoneShowingHistory(state);
    if (!isShowingHistory) {
        const edges = parseEdges(codeBox.value);
        const answers = findAnswersLeadingTo(findParentNodeId(choiceId, edges), edges, getEditorGraph());
        phonePath.length = 0;
        phonePath.push(...answers);
    }
    phonePath.push(choiceId);
}
function updatePhonePathFromButton(target: HTMLButtonElement) {
    const isUndo = target.dataset.undo !== undefined;
    if (isUndo) {
        phonePath.pop();
    }
    else if (target.dataset.choose) {
        appendChosenAnswerToPhonePath(target.dataset.choose);
    }
    else {
        const [indexStr, choiceId] = target.dataset.revert!.split(':');
        phonePath.length = Number(indexStr);
        phonePath.push(choiceId);
    }
}
function moveOutputBoxToNode(nodeId: string) {
    // centerNodeInViewport(outputBox, diagramBox, state.currentBottomQ);
    const node = diagramBox.querySelector('[id*="flowchart-' + nodeId + '-"]')!;
    const outputRect = outputBox.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    outputBox.scrollBy({
        left: nodeRect.left + nodeRect.width / 2 - outputRect.left - outputBox.clientWidth / 2,
        top: nodeRect.top + nodeRect.height / 2 - outputRect.top - outputBox.clientHeight / 2,
        behavior: 'smooth',
    });
}
function selectOpenDecisionInMainView() {
    // if (state.currentBottomQ) {
    const openDecisionId = state.currentBottomQ;
    if (!openDecisionId)
        return;
    // A view can leave the open decision out of the main view.
    const isOpenDecisionDrawn = isNodeDrawn(openDecisionId);
    if (!isOpenDecisionDrawn)
        return;
    state.currentDecisionId = openDecisionId;
    selectEditorNode(openDecisionId);
    moveOutputBoxToNode(openDecisionId);
}
// A phone choice also selects and scrolls the main view to the next open decision.
async function selectPhoneChoice(event: MouseEvent) {
    const target = findPhoneChoiceButton(event);
    if (!target)
        return;
    const isSpecialCaseHandled = await executePhoneButtonSpecialCase(target);
    if (isSpecialCaseHandled)
        return;
    updatePhonePathFromButton(target);
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    await render();
    selectOpenDecisionInMainView();
}
export function registerPhoneChoiceEvents() {
    phoneDiagramBox.addEventListener('click', selectPhoneChoice);
}
