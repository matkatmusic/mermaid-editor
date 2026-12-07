// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { getDeclarationSuffix } from '../../model/editorParse.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { appendInlineDecl, buildChoiceId, buildSourceWithLinesReplaced, getNextEditorId } from '../../model/source-edit.ts';
import { appendInlineDecl } from '../../model/sourceEditInlineDeclarations.ts';
import { buildChoiceId, getChoiceSuffixFromLabel, getNextEditorId } from '../../model/sourceEditIds.ts';
import { buildSourceWithLinesReplaced } from '../../model/sourceEditLinesReplaced.ts';
// import { applyEditorSource } from './editor-actions.ts';
import { applyEditorSource, setEditorActionPromise } from './editorActions.ts';
import type { EditorEdge, EditorGraph } from '../../model/editorTypes.ts';

function getOutgoingEdges(graph: EditorGraph, nodeId: string): EditorEdge[] {
    const outgoingEdges: EditorEdge[] = [];
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        if (edge.from !== nodeId)
            continue;
        outgoingEdges.push(edge);
    }
    return outgoingEdges;
}

function collectEdgeLineIndexes(edges: EditorEdge[]): Set<number> {
    const lineIndexes = new Set<number>();
    for (const edge of edges)
        lineIndexes.add(edge.lineIndex);
    return lineIndexes;
}

function buildQuestionHeaderLines(selected: string, qId: string): string[] {
    const yesId = buildChoiceId(qId, 'Y');
    const noId = buildChoiceId(qId, 'N');
    return [
        `  ${selected} --> ${qId}`,
        `  ${qId}{{"New question"}}`,
        `  ${yesId}["Yes"]`,
        `  ${noId}["No"]`,
        `  ${qId} --> ${yesId}`,
        `  ${qId} --> ${noId}`,
    ];
}

function buildNewQuestionLines(graph: EditorGraph, selected: string, qId: string, outgoingEdges: EditorEdge[]): string[] {
    const yesId = buildChoiceId(qId, 'Y');
    const noId = buildChoiceId(qId, 'N');
    const newLines = buildQuestionHeaderLines(selected, qId);
    for (const edge of outgoingEdges)
        appendInlineDecl(edge, edge.to, graph, newLines);
    for (const edge of outgoingEdges) {
        newLines.push(`  ${yesId} --> ${edge.to}`);
        newLines.push(`  ${noId} --> ${edge.to}`);
    }
    return newLines;
}

export function addQuestionAfter() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const selected = state.selectedEditorNodeId;
    const outgoingEdges = getOutgoingEdges(graph, selected);
    const qId = getNextEditorId('Q_NEW', graph);
    const newLines = buildNewQuestionLines(graph, selected, qId, outgoingEdges);
    const removedLineIndexes = collectEdgeLineIndexes(outgoingEdges);
    setEditorActionPromise(applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines)));
}

function buildNewBlockLines(graph: EditorGraph, selected: string, bId: string, outgoingEdges: EditorEdge[]): string[] {
    const newLines = [`  ${selected} --> ${bId}`, `  ${bId}["New block"]`];
    for (const edge of outgoingEdges)
        appendInlineDecl(edge, edge.to, graph, newLines);
    for (const edge of outgoingEdges)
        newLines.push(`  ${bId} --> ${edge.to}`);
    return newLines;
}

export function addBlockAfter() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const selected = state.selectedEditorNodeId;
    const outgoingEdges = getOutgoingEdges(graph, selected);
    const bId = getNextEditorId('B_NEW', graph);
    const newLines = buildNewBlockLines(graph, selected, bId, outgoingEdges);
    const removedLineIndexes = collectEdgeLineIndexes(outgoingEdges);
    setEditorActionPromise(applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines)));
}

function findLabelledEdgeFrom(graph: EditorGraph, questionId: string): EditorEdge | undefined {
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        const isFromQuestion = edge.from === questionId;
        const hasLabel = !!edge.label;
        const isLabelled = isFromQuestion && hasLabel;
        if (isLabelled)
            return edge;
    }
    return undefined;
}

function buildLabelledChoiceLines(graph: EditorGraph, questionId: string, labelled: EditorEdge): string[] {
    const suffix = getChoiceSuffixFromLabel(labelled.label!);
    const cid = buildChoiceId(questionId, suffix);
    const targetNode = graph.nodes.get(labelled.to);
    const isTargetOnEdgeLine = targetNode?.lineIndex === labelled.lineIndex;
    const targetSuffix = isTargetOnEdgeLine ? getDeclarationSuffix(targetNode!) : '';
    return [
        `  ${cid}["${labelled.label}"]`,
        `  ${questionId} --> ${cid}`,
        `  ${cid} --> ${labelled.to}${targetSuffix}`,
    ];
}

function buildNewChoiceLines(graph: EditorGraph, questionId: string): string[] {
    let suffix = 'NEW';
    let n = 1;
    while (graph.nodes.has(buildChoiceId(questionId, suffix)))
        suffix = 'NEW' + (++n);
    const cid = buildChoiceId(questionId, suffix);
    return [`  ${cid}["New choice"]`, `  ${questionId} --> ${cid}`];
}

export function addChoice() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const questionId = state.selectedEditorNodeId;
    const labelled = findLabelledEdgeFrom(graph, questionId);
    const removedLineIndexes = new Set<number>();
    if (labelled)
        removedLineIndexes.add(labelled.lineIndex);
    const newLines = labelled ? buildLabelledChoiceLines(graph, questionId, labelled) : buildNewChoiceLines(graph, questionId);
    setEditorActionPromise(applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines)));
}
