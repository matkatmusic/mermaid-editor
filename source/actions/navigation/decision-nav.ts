// import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
// import type { EditorGraph } from '../../model/editor-types.ts';
import type { Edge, EditorGraph } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { state } from '../../app/state.ts';
// import { phonePath, state } from '../../app/state.ts';
import { chosenAnswers, phonePath, state } from '../../app/state.ts';
// import type { Edge } from '../../app/dom.ts';
import { parentOf } from '../../model/graph-slice.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { findRoots } from '../../model/filtered-route-view-model.ts';
// import { findAnswersFromRoot } from '../../model/phone-render.ts';
import { findAnswersFromRoot, listStartNodes } from '../../model/phone-render.ts';
// import { decisionCounter, diagramBox, outputBox } from '../../app/dom.ts';
// import { diagramBox, outputBox } from '../../app/dom.ts';
// import { codeBox, diagramBox, isDiagramViewTarget, isTextBoxTarget, nextDecisionBtn, outputBox, previousDecisionBtn } from '../../app/dom.ts';
import { codeBox, diagramBox, isDiagramViewTarget, isTextBoxTarget, nextDecisionBtn, outputBox, phoneDiagramBox, previousDecisionBtn } from '../../app/dom.ts';
import { parseEditorGraph } from '../../model/editor-graph-parse.ts';
import { refuseMoveWhileNodeNameIsInvalid } from '../edit/editor-rename.ts';
import { saveEditorViewState } from '../file/editor-view-state.ts';
// import { reportEditorValidationError } from '../../views/main-diagram/render-helpers.ts';
import { applyPathHighlight, reportEditorValidationError } from '../../views/main-diagram/render-helpers.ts';
// import { setStatus } from '../../views/header-bar/diagram-io.ts';
import { setStatus, showDecisionCounter } from '../../views/header-bar/diagram-io.ts';
import { selectEditorNode } from '../edit/editor-actions.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { findNearestFeedingChoice } from '../../model/decision-search.ts';
import { findNearestFeedingChoice, listDecisionNodes } from '../../model/decision-search.ts';
import { isNodeDrawn } from './filtered-route-view.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

// A click on any main-view node: the phone shows the path from a start node to it, then walks on to the next open decision.
export function selectPhonePathToNode(nodeId: string, edges: Edge[], graph: EditorGraph) {
  // const isChoice = graph.nodes.get(nodeId)?.kind === 'choice';
  // A choice with no incoming arrow has no decision above it, so the phone treats it as a block.
  const isChoice = graph.nodes.get(nodeId)?.kind === 'choice' && edges.some(([, to]) => to === nodeId);
  const targetId = isChoice ? parentOf(nodeId, edges) : nodeId;
  let startNodeId: string | undefined;
  let answers: string[] | undefined;
  // for (const root of findRoots(edges)) {
  for (const root of listStartNodes(edges, graph, targetId)) {
    answers = findAnswersFromRoot(root, targetId, edges, graph);
    if (answers) {
      startNodeId = root;
      break;
    }
  }
  if (!answers)
    throw new Error(`No phone path leads from a start node to ${nodeId}`);
  phonePath.length = 0;
  phonePath.push(...answers);
  if (isChoice)
    phonePath.push(nodeId);
  state.phoneStartNodeId = startNodeId!;
  state.phoneClickedNodeId = nodeId;
  state.phoneClickedAtMs = Date.now();
  state.phoneFocusNodeId = null;
  state.phoneFocusUsesDecisionContext = false;
  state.phonePreviewChoiceId = null;
}

// A file load shows the selected block in the phone, as a click on that block does.
export async function showPhonePathToSelectedBlock(graph: EditorGraph) {
  const nodeId = state.selectedEditorNodeId;
  if (!nodeId)
    return;
  if (!graph.nodes.has(nodeId))
    return;
  selectPhonePathToNode(nodeId, parseEdges(codeBox.value), graph);
  await render();
}

// Shortest answer list that buildHistoryRows walks from any start node to questionId.
export function findAnswersLeadingTo(questionId: string, edges: Edge[], graph: EditorGraph): string[] {
  for (const root of findRoots(edges)) {
    const answers = findAnswersFromRoot(root, questionId, edges, graph);
    if (answers) {
      state.phoneStartNodeId = root;
      return answers;
    }
  }
  throw new Error(`No phone path leads from the start to ${questionId}`);
}

export function clearInvalidPhonePreview(graph: EditorGraph) {
  const hasFocus = !!state.phoneFocusNodeId;
  const isFocusNotQuestion = graph.nodes.get(state.phoneFocusNodeId ?? '')?.kind !== 'question';
  const isFocusInvalid = hasFocus && isFocusNotQuestion;
  if (isFocusInvalid) {
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
  }
  const hasPreview = !!state.phonePreviewChoiceId;
  if (!hasPreview)
    return;
  const feedingChoice = findNearestFeedingChoice(state.phonePreviewChoiceId!, graph);
  const isPreviewInvalid = feedingChoice !== state.phonePreviewChoiceId;
  if (isPreviewInvalid)
    state.phonePreviewChoiceId = null;
}

export function updateDecisionCounter(graph: EditorGraph) {
  const decisions = listDecisionNodes(graph);
  if (decisions.length === 0) {
    state.currentDecisionId = null;
    // decisionCounter.textContent = '0 / 0';
    showDecisionCounter(0, 0);
    return decisions;
  }
  let hasCurrentDecision = false;
  for (const node of decisions) {
    const isCurrent = node.id === state.currentDecisionId;
    if (isCurrent) {
      hasCurrentDecision = true;
      break;
    }
  }
  if (!hasCurrentDecision) {
    let selectedDecisionId: string | undefined;
    for (const node of decisions) {
      const isSelected = node.id === state.selectedEditorNodeId;
      if (isSelected) {
        selectedDecisionId = node.id;
        break;
      }
    }
    state.currentDecisionId = selectedDecisionId ?? decisions[0].id;
  }
  let current = 0;
  for (let i = 0; i < decisions.length; i++) {
    const isCurrent = decisions[i].id === state.currentDecisionId;
    if (isCurrent) {
      current = i + 1;
      break;
    }
  }
  // decisionCounter.textContent = `${current} / ${decisions.length}`;
  showDecisionCounter(current, decisions.length);
  return decisions;
}

export async function moveToDecision(step: 1 | -1) {
  let graph: EditorGraph;
  try {
    graph = getEditorGraph();
  }
  catch (error) {
    reportEditorValidationError(error);
    return;
  }
  const decisions = updateDecisionCounter(graph);
  if (decisions.length === 0) {
    setStatus('No decisions in this diagram');
    return;
  }
  const selected = graph.nodes.get(state.selectedEditorNodeId ?? '');
  // const nearest = selected ? findNearestDecision(selected.id, step, graph) : undefined;
  const anchorId = selected?.kind === 'question' ? selected.id : state.currentDecisionId;
  let currentIndex = -1;
  for (let i = 0; i < decisions.length; i++) {
    const isAnchor = decisions[i].id === anchorId;
    if (isAnchor) {
      currentIndex = i;
      break;
    }
  }
  // const nextIndex = (currentIndex + step + decisions.length) % decisions.length;
  // const decision = decisions[nextIndex];
  // A view leaves some decisions out; the buttons skip them.
  let nextIndex = currentIndex;
  for (let tried = 0; tried < decisions.length; tried++) {
    nextIndex = (nextIndex + step + decisions.length) % decisions.length;
    if (isNodeDrawn(decisions[nextIndex].id))
      break;
  }
  const decision = decisions[nextIndex];
  if (!isNodeDrawn(decision.id))
    return;
  state.currentDecisionId = decision.id;
  state.phoneFocusNodeId = decision.id;
  state.phoneFocusUsesDecisionContext = true;
  state.phonePreviewChoiceId = null;
  selectEditorNode(decision.id);
  updateDecisionCounter(graph);
  await render();
  // A slow render can let another change clobber selection mid-await, so reassert it after.
  selectEditorNode(decision.id);
  updateDecisionCounter(graph);
  moveNodeToViewportCenter(outputBox, diagramBox, decision.id);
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

function selectNeighborNodeOnArrowKey(event: KeyboardEvent) {
  const isArrowUp = event.key === 'ArrowUp';
  const isArrowDown = event.key === 'ArrowDown';
  if (!isArrowUp && !isArrowDown)
    return;
  if (!isDiagramViewTarget(event.target))
    return;
  const selectedId = state.selectedEditorNodeId;
  if (!selectedId)
    return;
  if (refuseMoveWhileNodeNameIsInvalid())
    return;
  const { graph, problems } = parseEditorGraph(codeBox.value);
  if (problems.length)
    throw new Error(problems.join('; '));
  // const neighborEdge = isArrowDown
  //   ? graph.edges.find((edge) => edge.from === selectedId)
  //   : graph.edges.find((edge) => edge.to === selectedId);
  // A view leaves some blocks out; the arrow keys skip them.
  const isStepDown = (edge: { from: string; to: string }) => edge.from === selectedId && isNodeDrawn(edge.to);
  const isStepUp = (edge: { from: string; to: string }) => edge.to === selectedId && isNodeDrawn(edge.from);
  const neighborEdge = graph.edges.find(isArrowDown ? isStepDown : isStepUp);
  if (!neighborEdge)
    return;
  event.preventDefault();
  const neighborId = isArrowDown ? neighborEdge.to : neighborEdge.from;
  selectEditorNode(neighborId);
  moveNodeToViewportCenter(outputBox, diagramBox, neighborId);
  saveEditorViewState();
}
document.addEventListener('keydown', selectNeighborNodeOnArrowKey);

function moveToQuestionOnAngleBracket(event: KeyboardEvent) {
  const isNext = event.key === '>';
  const isPrevious = event.key === '<';
  if (!isNext && !isPrevious)
    return;
  if (isTextBoxTarget(event.target))
    return;
  event.preventDefault();
  if (isNext)
    nextDecisionBtn.click();
  else
    previousDecisionBtn.click();
}
document.addEventListener('keydown', moveToQuestionOnAngleBracket);
