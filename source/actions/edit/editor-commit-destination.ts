import { findOutgoingDestination } from '../../model/source-edit-ids.ts';
import { removeOutgoing, replaceOutgoing } from '../../model/source-edit-outgoing.ts';
import { applyEditorSource, appendEditorAction } from './editor-actions.ts';
import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
import '../../views/inspector/node-inspector.ts';
import { encodeLabelLineBreaks, encodeLabelQuotes } from '../../model/editor-label-text.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
// import { moveNodeToViewportCenter } from '../navigation/decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import '../navigation/decision-nav.ts';
import { createDecisionAfter } from './editor-insert-decision-after.ts';
import { createStaticAfter } from './editor-insert-static-after.ts';
import { destinationSelect, diagramBox, nodeTextInput, outputBox } from '../../app/dom.ts';
import { blockEditInFilteredRouteView } from '../navigation/filtered-route-view-state.ts';
import { updateNodeText } from './editor-commit-text.ts';

// export function applyDestination(destination: string) {
//     const id = state.selectedEditorNodeId;
//     if (!id)
//         return;
//     const graph = getEditorGraph();
//     const node = graph.nodes.get(id);
//     const isMissing = !node;
//     const isQuestion = node?.kind === 'question';
//     const isUnsupported = isMissing || isQuestion;
//     if (isUnsupported)
//         return;
//     const createsStatic = destination === NEW_STATIC_DESTINATION;
//     const createsDecision = destination === NEW_DECISION_DESTINATION;
//     const createsNothing = !createsStatic && !createsDecision;
//     const isSameDestination = findOutgoingDestination(id, graph) === (destination || undefined);
//     const isUnchanged = createsNothing && isSameDestination;
//     if (isUnchanged)
//         return;
//     // const text = nodeTextInput.value.trim();
//     const text = nodeTextInput.value;
//     if (encodeLabelLineBreaks(encodeLabelQuotes(text), node!.label) !== node!.label)
//         updateNodeText(id, text);
//     async function applyDestinationChange() {
//         const currentGraph = getEditorGraph();
//         if (createsStatic)
//             await createStaticAfter(id!, currentGraph);
//         else if (createsDecision)
//             await createDecisionAfter(id!, currentGraph);
//         else {
//             const source = destination
//                 ? replaceOutgoing(id!, destination, currentGraph)
//                 : removeOutgoing(id!, currentGraph);
//             await applyEditorSource(source);
//         }
//         const centeredId = createsDecision ? state.selectedEditorNodeId! : id!;
//         moveNodeToViewportCenter(outputBox, diagramBox, centeredId);
//     }
//     appendEditorAction(applyDestinationChange);
// }

function isDestinationUnchanged(id: string, destination: string, graph: EditorGraph) {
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
    // const text = nodeTextInput.value.trim();
    const text = nodeTextInput.value;
    const encodedQuotes = encodeLabelQuotes(text);
    const encodedText = encodeLabelLineBreaks(encodedQuotes, label);
    const isTextChanged = encodedText !== label;
    if (isTextChanged)
        updateNodeText(id, text);
}

async function applyDestinationSource(id: string, destination: string, graph: EditorGraph) {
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
        await applyDestinationSource(id, destination, getEditorGraph());
        const createsDecision = destination === NEW_DECISION_DESTINATION;
        const centeredId = createsDecision ? state.selectedEditorNodeId! : id;
        moveNodeToViewportCenter(outputBox, diagramBox, centeredId);
    }
    return applyDestinationChange;
}

export function applyDestination(destination: string) {
    const id = state.selectedEditorNodeId;
    if (!id)
        return;
    const graph = getEditorGraph();
    const node = graph.nodes.get(id);
    const isUnsupported = isUnsupportedNode(node);
    if (isUnsupported)
        return;
    const isUnchanged = isDestinationUnchanged(id, destination, graph);
    if (isUnchanged)
        return;
    updateNodeTextWhenChanged(id, node!.label);
    appendEditorAction(createDestinationChangeAction(id, destination));
}

export function applyDestinationSelection() {
    const isRefused = blockEditInFilteredRouteView('changeDestination', null);
    if (isRefused)
        return;
    applyDestination(destinationSelect.value);
}
