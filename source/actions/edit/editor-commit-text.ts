import { applyEditorSource, appendEditorAction, selectEditorNode } from './editor-actions.ts';
import { state } from '../../app/state.ts';
import { replaceDeclarationInLine } from '../../model/source-edit-ids.ts';
import { encodeLabelLineBreaks, encodeLabelQuotes } from '../../model/editor-label-text.ts';
import { setInspectorDestinationFocus } from '../../views/inspector/node-inspector-focus.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { nodeTextInput } from '../../app/dom.ts';
import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { buildSubgraphTitledSource, findSubgraph } from '../../model/subgraph.ts';

async function applySubgraphTitle(graph: EditorGraph, id: string, text: string) {
    const subgraph = findSubgraph(graph.lines, id);
    if (!subgraph)
        return;
    const label = encodeLabelLineBreaks(encodeLabelQuotes(text), subgraph.label);
    if (label === subgraph.label)
        return;
    await applyEditorSource(buildSubgraphTitledSource(graph.lines, subgraph, label));
}

// export function updateNodeText(id = state.selectedEditorNodeId, text = nodeTextInput.value.trim()) {
// export function updateNodeText(id = state.selectedEditorNodeId ?? state.selectedSubgraphId, text = nodeTextInput.value.trim()) {
export function updateNodeText(id = state.selectedEditorNodeId ?? state.selectedSubgraphId, text = nodeTextInput.value) {
    if (!id)
        return;
    const advance = state.advanceAfterDecisionText?.decisionId === id ? state.advanceAfterDecisionText : null;
    const focusDestination = state.focusDestinationAfterTextId === id;
    if (advance)
        state.advanceAfterDecisionText = null;
    if (focusDestination)
        state.focusDestinationAfterTextId = null;
    appendEditorAction(applyNodeTextUpdate.bind(null, id, text, advance, focusDestination));
}

function selectNodeAfterTextUpdate(id: string, advance: { choiceId: string } | null, focusDestination: boolean) {
    if (advance) {
        selectEditorNode(advance.choiceId);
        setInspectorDestinationFocus();
    }
    else if (focusDestination) {
        selectEditorNode(id);
        setInspectorDestinationFocus();
    }
}

async function applyNodeTextUpdate(id: string, text: string, advance: { choiceId: string } | null, focusDestination: boolean) {
    const graph = getEditorGraph();
    const node = graph.nodes.get(id);
    // if (!node)
    //   return;
    if (!node) {
        await applySubgraphTitle(graph, id, text);
        return;
    }
    await applyNodeLabelText(graph, node, id, text);
    selectNodeAfterTextUpdate(id, advance, focusDestination);
}

async function applyNodeLabelText(graph: EditorGraph, node: EditorNode, id: string, text: string) {
    const sourceText = encodeLabelLineBreaks(encodeLabelQuotes(text), node.label);
    if (node.label === sourceText)
        return;
    const decisionToken = node.isHexagon ? `${id}{{"${sourceText}"}}` : `${id}{"${sourceText}"}`;
    const newToken = node.kind === 'question' ? decisionToken : `${id}["${sourceText}"]`;
    const lines = graph.lines.slice();
    lines[node.lineIndex] = replaceDeclarationInLine(lines[node.lineIndex], id, newToken);
    await applyEditorSource(lines.join('\n'));
}
