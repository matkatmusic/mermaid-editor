import { findOutgoingDestination, removeOutgoing, replaceOutgoing } from '../../model/source-edit.ts';
import { applyEditorSource, appendEditorAction, selectEditorNode } from './editor-actions.ts';
import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
// import { replaceDeclarationInLine } from '../../views/inspector/node-inspector.ts';
import { replaceDeclarationInLine } from '../../model/source-edit.ts';
import '../../views/inspector/node-inspector.ts';
import { decodeLabelLineBreaks, encodeLabelLineBreaks, encodeLabelQuotes } from '../../model/editor-parse.ts';
import { setInspectorDestinationFocus } from '../../views/inspector/node-inspector-focus.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { moveNodeToViewportCenter } from '../navigation/decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import '../navigation/decision-nav.ts';
import { createDecisionAfter, createStaticAfter } from './editor-insert-after.ts';
import { destinationSelect, diagramBox, nodeLevelSelect, nodeNotesInput, nodeTextInput, outputBox } from '../../app/dom.ts';
import { buildSourceWithNodeProps } from '../../model/node-props.ts';
import { buildSourceWithoutNodeSize } from '../../model/node-size.ts';
import { refuseEditInFilteredRouteView } from '../navigation/filtered-route-view.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import { buildSubgraphTitledSource, findSubgraph } from '../../model/subgraph.ts';

// Rewrites only this decision's declaration between Q_X{{"text"}} (hexagon) and Q_X{"text"} (diamond); the text, class lines and edges stay.
export function updateDecisionShape(id: string | null, isHexagon: boolean) {
  if (!id)
    return;
  async function applyDecisionShapeUpdate() {
    const graph = getEditorGraph();
    const node = graph.nodes.get(id!);
    if (!node)
      return;
    const newToken = isHexagon ? `${id}{{"${node.label}"}}` : `${id}{"${node.label}"}`;
    const lines = graph.lines.slice();
    lines[node.lineIndex] = replaceDeclarationInLine(lines[node.lineIndex], id!, newToken);
    const newSource = lines.join('\n');
    // A diamond has no size, so its size line goes in the same edit.
    await applyEditorSource(isHexagon ? newSource : buildSourceWithoutNodeSize(newSource, id!));
  }
  appendEditorAction(applyDecisionShapeUpdate);
}

export function updateNodeNote(id = state.selectedEditorNodeId, text = nodeNotesInput.value.trim()) {
  if (!id)
    return;
  async function applyNodeNoteUpdate() {
    const graph = getEditorGraph();
    const node = graph.nodes.get(id!);
    if (!node || decodeLabelLineBreaks(node.note) === text)
      return;
    // const oldCount = node.note ? node.note.split('\n').length : 0;
    // const lines = graph.lines.slice();
    // const indent = lines[node.lineIndex].match(/^\s*/)![0];
    // const newNoteLines = text ? [`${indent}${NOTE_PREFIX} ${encodeLabelLineBreaks(text, node.note)}`] : [];
    // lines.splice(node.lineIndex - oldCount, oldCount, ...newNoteLines);
    // const indent = graph.lines[node.lineIndex].match(/^\s*/)![0];
    // const lines: string[] = [];
    // for (let lineIndex = 0; lineIndex < graph.lines.length; lineIndex++) {
    //   const isDeclarationLine = lineIndex === node.lineIndex;
    //   if (isDeclarationLine && text)
    //     lines.push(`${indent}${buildNoteLine(node.id, encodeLabelLineBreaks(text, node.note))}`);
    //   const isOldNoteOfNode = parseNoteLine(graph.lines[lineIndex])?.id === node.id;
    //   if (!isOldNoteOfNode)
    //     lines.push(graph.lines[lineIndex]);
    // }
    const note = text ? encodeLabelLineBreaks(text, node.note) : undefined;
    await applyEditorSource(buildSourceWithNodeProps(graph.lines.join('\n'), node.id, { note }));
  }
  appendEditorAction(applyNodeNoteUpdate);
}

// An empty choice is "none": the props line then has no level.
export function updateNodeLevel(id = state.selectedEditorNodeId, choice = nodeLevelSelect.value) {
  if (!id)
    return;
  async function applyNodeLevelUpdate() {
    const graph = getEditorGraph();
    const node = graph.nodes.get(id!);
    if (!node)
      return;
    const level = choice ? Number(choice) : undefined;
    await applyEditorSource(buildSourceWithNodeProps(graph.lines.join('\n'), node.id, { level }));
  }
  appendEditorAction(applyNodeLevelUpdate);
}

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
  async function applyNodeTextUpdate() {
    const graph = getEditorGraph();
    const node = graph.nodes.get(id!);
    // if (!node)
    //   return;
    if (!node) {
      await applySubgraphTitle(graph, id!, text);
      return;
    }
    const sourceText = encodeLabelLineBreaks(encodeLabelQuotes(text), node.label);
    if (node.label !== sourceText) {
      const decisionToken = node.isHexagon ? `${id}{{"${sourceText}"}}` : `${id}{"${sourceText}"}`;
      const newToken = node.kind === 'question' ? decisionToken : `${id}["${sourceText}"]`;
      const lines = graph.lines.slice();
      lines[node.lineIndex] = replaceDeclarationInLine(lines[node.lineIndex], id!, newToken);
      await applyEditorSource(lines.join('\n'));
    }
    if (advance) {
      selectEditorNode(advance.choiceId);
      setInspectorDestinationFocus();
    }
    else if (focusDestination) {
      selectEditorNode(id!);
      setInspectorDestinationFocus();
    }
  }
  appendEditorAction(applyNodeTextUpdate);
}

export function applyDestination(destination: string) {
  const id = state.selectedEditorNodeId;
  if (!id)
    return;
  const graph = getEditorGraph();
  const node = graph.nodes.get(id);
  const isMissing = !node;
  const isQuestion = node?.kind === 'question';
  const isUnsupported = isMissing || isQuestion;
  if (isUnsupported)
    return;
  const createsStatic = destination === NEW_STATIC_DESTINATION;
  const createsDecision = destination === NEW_DECISION_DESTINATION;
  const createsNothing = !createsStatic && !createsDecision;
  const isSameDestination = findOutgoingDestination(id, graph) === (destination || undefined);
  const isUnchanged = createsNothing && isSameDestination;
  if (isUnchanged)
    return;
  // const text = nodeTextInput.value.trim();
  const text = nodeTextInput.value;
  if (encodeLabelLineBreaks(encodeLabelQuotes(text), node!.label) !== node!.label)
    updateNodeText(id, text);
  async function applyDestinationChange() {
    const currentGraph = getEditorGraph();
    if (createsStatic)
      await createStaticAfter(id!, currentGraph);
    else if (createsDecision)
      await createDecisionAfter(id!, currentGraph);
    else {
      const source = destination
        ? replaceOutgoing(id!, destination, currentGraph)
        : removeOutgoing(id!, currentGraph);
      await applyEditorSource(source);
    }
    const centeredId = createsDecision ? state.selectedEditorNodeId! : id!;
    moveNodeToViewportCenter(outputBox, diagramBox, centeredId);
  }
  appendEditorAction(applyDestinationChange);
}

export function applyDestinationSelection() {
  if (refuseEditInFilteredRouteView('changeDestination', null))
    return;
  applyDestination(destinationSelect.value);
}
