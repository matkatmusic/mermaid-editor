import type { Edge } from './editor-types.ts';
import type { EditorGraph, EditorNode } from './editor-types.ts';
import { getChoicesOf, findParentNodeId } from './graph-slice.ts';
import { listStartNodes } from './phone-render.ts';
import { findAnswersFromRoot } from './phone-route-search.ts';

// The clicked start node when there is one; otherwise the start node that leads to the first answer.
// function findHistoryRoot(edges: Edge[], graph: EditorGraph) {
function findHistoryRoot(edges: Edge[], graph: EditorGraph, answers: string[], startNodeId: string | null) {
    // const roots = findRoots(edges);
    const roots = listStartNodes(edges, graph, startNodeId);
    // const isClickedStartNodeKnown = roots.includes(state.phoneStartNodeId!);
    const isClickedStartNodeKnown = roots.includes(startNodeId!);
    if (isClickedStartNodeKnown)
    // return state.phoneStartNodeId!;
        return startNodeId!;
    // const hasNoAnswers = phonePath.length === 0;
    if (answers.length === 0)
        return roots[0];
    // const firstAnsweredQuestion = parentOf(phonePath[0], edges);
    const firstAnsweredQuestion = findParentNodeId(answers[0], edges);
    for (const root of roots) {
        const answers = findAnswersFromRoot(root, firstAnsweredQuestion, edges, graph);
        if (answers)
            return root;
    }
    return roots[0];
}

export type Row =
  | { status: 'block'; id: string }
  | { status: 'active'; id: string }
  | { status: 'past'; id: string; chosenChoiceId: string; declinedChoiceIds: string[]; revertIndex?: number };

function compareNodesByLine(a: EditorNode, b: EditorNode) {
    return a.lineIndex - b.lineIndex;
}

// No edges to walk (e.g. a single declared node): show every declared node standalone.
function buildStandaloneRows(graph: EditorGraph): Row[] {
    const sorted = [...graph.nodes.values()].sort(compareNodesByLine);
    const standaloneRows: Row[] = [];
    for (const node of sorted) {
        const isBlock = node.kind === 'block';
        if (isBlock)
            standaloneRows.push({ status: 'block', id: node.id });
        else
            standaloneRows.push({ status: 'active', id: node.id });
    }
    return standaloneRows;
}

function listDeclinedChoiceIds(choices: string[], answered: string): string[] {
    const declinedChoiceIds: string[] = [];
    for (const choiceId of choices) {
        const isChosen = choiceId === answered;
        if (!isChosen)
            declinedChoiceIds.push(choiceId);
    }
    return declinedChoiceIds;
}

function isEdgeTarget(id: string, edges: Edge[]): boolean {
    for (const [, to] of edges) {
        const isIncoming = to === id;
        if (isIncoming)
            return true;
    }
    return false;
}

interface HistoryStep {
    next: string | undefined;
    pathIndex: number;
}

// An unanswered multi-choice question becomes the active row and ends the walk (next is undefined).
function buildQuestionStep(cur: string, edges: Edge[], graph: EditorGraph, answers: string[], pathIndex: number, rows: Row[]): HistoryStep {
    const choices = getChoicesOf(cur, edges);
    // const hasAnswer = pathIndex < phonePath.length && choices.includes(phonePath[pathIndex]);
    const hasAnswer = pathIndex < answers.length && choices.includes(answers[pathIndex]);
    const isSingleChoice = choices.length === 1;
    const isUnanswerable = !hasAnswer && !isSingleChoice;
    if (isUnanswerable) {
        rows.push({ status: 'active', id: cur });
        return { next: undefined, pathIndex };
    }
    // const answered = hasAnswer ? phonePath[pathIndex] : choices[0];
    const answered = hasAnswer ? answers[pathIndex] : choices[0];
    rows.push({ status: 'past', id: cur, chosenChoiceId: answered, declinedChoiceIds: listDeclinedChoiceIds(choices, answered), revertIndex: pathIndex });
    const isAnswerAChoice = graph.nodes.get(answered)?.kind === 'choice';
    const next = isAnswerAChoice ? getChoicesOf(answered, edges)[0] : answered;
    return { next, pathIndex: hasAnswer ? pathIndex + 1 : pathIndex };
}

function buildBlockStep(cur: string, kind: string, edges: Edge[], pathIndex: number, rows: Row[]): HistoryStep {
    // if (kind === 'block')
    // A choice with no incoming arrow has no decision to draw it, so it gets a block row.
    const isShownAsBlock = kind === 'block' || !isEdgeTarget(cur, edges);
    if (isShownAsBlock)
        rows.push({ status: 'block', id: cur });
    const nexts = getChoicesOf(cur, edges);
    const isSingleChain = nexts.length === 1;
    return { next: isSingleChain ? nexts[0] : undefined, pathIndex };
}

function buildHistoryStep(cur: string, edges: Edge[], graph: EditorGraph, answers: string[], pathIndex: number, rows: Row[]): HistoryStep {
    const kind = graph.nodes.get(cur)?.kind ?? 'block';
    const isQuestion = kind === 'question';
    if (isQuestion)
        return buildQuestionStep(cur, edges, graph, answers, pathIndex, rows);
    return buildBlockStep(cur, kind, edges, pathIndex, rows);
}

function buildWalkedRows(root: string, edges: Edge[], graph: EditorGraph, answers: string[]): Row[] {
    const rows: Row[] = [];
    let cur: string | undefined = root;
    let pathIndex = 0;
    // A loop can revisit a node, adding a new row each time; maxSteps only bounds a pure block cycle.
    // const maxSteps = graph.nodes.size + phonePath.length + 1;
    const maxSteps = graph.nodes.size + answers.length + 1;
    for (let step = 0; step < maxSteps; step++) {
        if (cur === undefined)
            break;
        const historyStep = buildHistoryStep(cur, edges, graph, answers, pathIndex, rows);
        cur = historyStep.next;
        pathIndex = historyStep.pathIndex;
    }
    return rows;
}

// Walks answered history from the root in phonePath order, so every past decision renders masked. Single-choice questions answer themselves.
// export function buildHistoryRows(edges: Edge[], graph: EditorGraph): Row[] {
export function buildHistoryRows(edges: Edge[], graph: EditorGraph, answers: string[], startNodeId: string | null): Row[] {
    if (edges.length === 0)
        return buildStandaloneRows(graph);
    // let cur: string | undefined = findHistoryRoot(edges, graph);
    const root = findHistoryRoot(edges, graph, answers, startNodeId);
    return buildWalkedRows(root, edges, graph, answers);
}
