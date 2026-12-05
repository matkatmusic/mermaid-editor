import { parseEditorGraph } from './editor-graph-parse.ts';
import type { EditorGraph } from './editor-types.ts';
import { buildBlockRemovedSource } from './source-edit-remove-block.ts';
import { buildQuestionRemovedSource } from './source-edit-remove-question.ts';

function getChoiceIds(graph: EditorGraph, id: string): string[] {
    const choiceIds: string[] = [];
    for (const edge of graph.edges) {
        const leavesTheDecision = edge.from === id;
        // An arrow from the decision to itself is not a choice.
        const endsElsewhere = edge.to !== id;
        const isChoice = leavesTheDecision && endsElsewhere;
        if (isChoice)
            choiceIds.push(edge.to);
    }
    return choiceIds;
}

function buildSourceWithNodeRemoved(source: string, id: string): string {
    const { graph, problems } = parseEditorGraph(source);
    if (problems.length)
        throw new Error(problems.join('; '));
    const node = graph.nodes.get(id);
    // An earlier removal in this same delete can already have taken this node away.
    if (!node)
        return source;
    if (node.kind === 'question') {
        // const choices = graph.edges.filter((edge) => edge.from === id).map((edge) => edge.to);
        return buildQuestionRemovedSource(graph, id, getChoiceIds(graph, id), 0);
    }
    // else if (node.kind === 'choice')
    //   source = buildChoiceRemovedSource(graph, id);
    return buildBlockRemovedSource(graph, id);
}

// function buildSourceWithNodesRemoved(ids: string[]) {
export function buildSourceWithNodesRemoved(source: string, ids: string[]): string {
    // let source = codeBox.value;
    for (const id of ids)
        source = buildSourceWithNodeRemoved(source, id);
    return source;
}
