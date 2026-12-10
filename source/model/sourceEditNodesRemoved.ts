import { parseEditorGraph } from './editorGraphParse.ts';
import { listDecisionToBlockArrows } from './editorGraphParseChecks.ts';
import type { EditorGraph } from './editorTypes.ts';
import { buildBlockRemovedSource } from './sourceEditRemoveBlock.ts';
import { buildQuestionRemovedSource } from './sourceEditRemoveQuestion.ts';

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
    // A removal before this one can point a decision at a block; a later removal can take that arrow away.
    const hasOtherProblem = problems.length > listDecisionToBlockArrows(graph).length;
    if (hasOtherProblem)
        throw new Error(problems.join('; '));
    const node = graph.nodes.get(id);
    // An earlier removal in this same delete can already have taken this node away.
    if (!node)
        return source;
    if (node.kind === 'question') {
        return buildQuestionRemovedSource(graph, id, getChoiceIds(graph, id), 0);
    }
    // else if (node.kind === 'choice')
    return buildBlockRemovedSource(graph, id);
}

export function buildSourceWithNodesRemoved(source: string, ids: string[]): string {
    for (const id of ids)
        source = buildSourceWithNodeRemoved(source, id);
    return source;
}
