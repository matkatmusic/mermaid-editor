import type { Edge, EditorGraph } from '../../model/editorTypes.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { findParentNodeId } from '../../model/graphSlice.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { findRoots } from '../../model/pathWalk.ts';
import { listStartNodes } from '../../model/phoneRender.ts';
import { findAnswersFromRoot } from '../../model/phoneRouteSearch.ts';
import { codeBox } from '../../app/dom.ts';
import { render } from '../../views/main-diagram/render.ts';
import { findNearestFeedingChoice } from '../../model/decisionSearch.ts';

function isNodeTargetOfArrow(nodeId: string, edges: Edge[]) {
    for (const [, to] of edges) {
        const pointsAtNode = to === nodeId;
        if (pointsAtNode)
            return true;
    }
    return false;
}

// A choice with no incoming arrow has no decision above it, so the phone treats it as a block.
function isChoiceWithDecisionAbove(nodeId: string, edges: Edge[], graph: EditorGraph) {
    const isChoice = graph.nodes.get(nodeId)?.kind === 'choice';
    if (!isChoice)
        return false;
    return isNodeTargetOfArrow(nodeId, edges);
}

function findStartNodeAndAnswers(targetId: string, clickedNodeId: string, edges: Edge[], graph: EditorGraph) {
    // for (const root of findRoots(edges)) {
    for (const root of listStartNodes(edges, graph, targetId)) {
        const answers = findAnswersFromRoot(root, targetId, edges, graph);
        if (answers)
            return { startNodeId: root, answers };
    }
    throw new Error(`No phone path leads from a start node to ${clickedNodeId}`);
}

function setPhoneClickState(startNodeId: string, clickedNodeId: string) {
    const state = getState();
    state.phoneStartNodeId = startNodeId;
    state.phoneClickedNodeId = clickedNodeId;
    state.phoneClickedAtMs = Date.now();
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
}

// A click on a main-view node shows the phone path to that node.
export function selectPhonePathToNode(nodeId: string, edges: Edge[], graph: EditorGraph) {
    const isChoice = isChoiceWithDecisionAbove(nodeId, edges, graph);
    const targetId = isChoice ? findParentNodeId(nodeId, edges) : nodeId;
    const { startNodeId, answers } = findStartNodeAndAnswers(targetId, nodeId, edges, graph);
    const phonePath = getPhonePath();
    phonePath.length = 0;
    phonePath.push(...answers);
    if (isChoice)
        phonePath.push(nodeId);
    setPhoneClickState(startNodeId, nodeId);
}

// A file load shows the selected block in the phone, as a click on that block does.
export async function selectPhonePathToSelectedBlock(graph: EditorGraph) {
    const state = getState();
    const nodeId = state.selectedEditorNodeId;
    if (!nodeId)
        return;
    const isNodeInGraph = graph.nodes.has(nodeId);
    if (!isNodeInGraph)
        return;
    selectPhonePathToNode(nodeId, parseEdges(codeBox.value), graph);
    await render();
}

// Shortest answer list that buildHistoryRows walks from any start node to questionId.
export function findAnswersLeadingTo(questionId: string, edges: Edge[], graph: EditorGraph): string[] {
    const state = getState();
    for (const root of findRoots(edges)) {
        const answers = findAnswersFromRoot(root, questionId, edges, graph);
        if (answers) {
            state.phoneStartNodeId = root;
            return answers;
        }
    }
    throw new Error(`No phone path leads from the start to ${questionId}`);
}

function clearInvalidPhoneFocus(graph: EditorGraph) {
    const state = getState();
    const hasFocus = !!state.phoneFocusNodeId;
    const isFocusNotQuestion = graph.nodes.get(state.phoneFocusNodeId ?? '')?.kind !== 'question';
    const isFocusInvalid = hasFocus && isFocusNotQuestion;
    if (isFocusInvalid) {
        state.phoneFocusNodeId = null;
        state.phoneFocusUsesDecisionContext = false;
    }
}

export function clearInvalidPhonePreview(graph: EditorGraph) {
    clearInvalidPhoneFocus(graph);
    const state = getState();
    const hasPreview = !!state.phonePreviewChoiceId;
    if (!hasPreview)
        return;
    const feedingChoice = findNearestFeedingChoice(state.phonePreviewChoiceId!, graph);
    const isPreviewInvalid = feedingChoice !== state.phonePreviewChoiceId;
    if (isPreviewInvalid)
        state.phonePreviewChoiceId = null;
}
