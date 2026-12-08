import { findOutgoingDestination } from '../../model/sourceEditIds.ts';
import { removeOutgoing, replaceOutgoing } from '../../model/sourceEditOutgoing.ts';
import { applyEditorSource, appendEditorAction } from './editorActions.ts';
import { getNewDecisionDestination, getNewStaticDestination, getState } from '../../app/state.ts';
import '../../views/inspector/nodeInspector.ts';
import { encodeLabelLineBreaks, encodeLabelQuotes } from '../../model/editorLabelText.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import type { EditorGraph, EditorNode } from '../../model/editorTypes.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import '../navigation/decisionNav.ts';
import { createDecisionAfter } from './editorInsertDecisionAfter.ts';
import { createStaticAfter } from './editorInsertStaticAfter.ts';
import { destinationSelect, diagramBox, nodeTextInput, outputBox } from '../../app/dom.ts';
import { blockEditInFilteredRouteView } from '../navigation/filteredRouteViewState.ts';
import { updateNodeText } from './editorCommitText.ts';


function isDestinationUnchanged(id: string, destination: string, graph: EditorGraph) {
    const NEW_STATIC_DESTINATION = getNewStaticDestination();
    const NEW_DECISION_DESTINATION = getNewDecisionDestination();
    const createsStatic = destination === NEW_STATIC_DESTINATION;
    const createsDecision = destination === NEW_DECISION_DESTINATION;
    const createsNothing = !createsStatic && !createsDecision;
    const isSameDestination = findOutgoingDestination(id, graph) === (destination || undefined);
    return createsNothing && isSameDestination;
}

function isUnsupportedNode(node: EditorNode | undefined) {
    const isMissing = !node;
    const isQuestion = node?.kind === 'question';
    return isMissing || isQuestion;
}

function updateNodeTextWhenChanged(id: string, label: string) {
    const text = nodeTextInput.value;
    const encodedQuotes = encodeLabelQuotes(text);
    const encodedText = encodeLabelLineBreaks(encodedQuotes, label);
    const isTextChanged = encodedText !== label;
    if (isTextChanged)
        updateNodeText(id, text);
}

async function applyDestinationSource(id: string, destination: string, graph: EditorGraph) {
    const NEW_STATIC_DESTINATION = getNewStaticDestination();
    const NEW_DECISION_DESTINATION = getNewDecisionDestination();
    if (destination === NEW_STATIC_DESTINATION)
        await createStaticAfter(id, graph);
    else if (destination === NEW_DECISION_DESTINATION)
        await createDecisionAfter(id, graph);
    else {
        const source = destination
            ? replaceOutgoing(id, destination, graph)
            : removeOutgoing(id, graph);
        await applyEditorSource(source);
    }
}

function createDestinationChangeAction(id: string, destination: string) {
    async function applyDestinationChange() {
        const state = getState();
        const NEW_DECISION_DESTINATION = getNewDecisionDestination();
        await applyDestinationSource(id, destination, getEditorGraph());
        const createsDecision = destination === NEW_DECISION_DESTINATION;
        const centeredId = createsDecision ? state.selectedEditorNodeId! : id;
        moveNodeToViewportCenter(outputBox, diagramBox, centeredId);
    }
    return applyDestinationChange;
}

function appendDestinationChangeWhenChanged(id: string, label: string, destination: string, graph: EditorGraph) {
    const isUnchanged = isDestinationUnchanged(id, destination, graph);
    if (isUnchanged)
        return;
    updateNodeTextWhenChanged(id, label);
    appendEditorAction(createDestinationChangeAction(id, destination));
}

export function applyDestination(destination: string) {
    const state = getState();
    const id = state.selectedEditorNodeId;
    if (!id)
        return;
    const graph = getEditorGraph();
    const node = graph.nodes.get(id);
    const isUnsupported = isUnsupportedNode(node);
    if (isUnsupported)
        return;
    appendDestinationChangeWhenChanged(id, node!.label, destination, graph);
}

export function applyDestinationSelection() {
    const isRefused = blockEditInFilteredRouteView('changeDestination', null);
    if (isRefused)
        return;
    applyDestination(destinationSelect.value);
}
