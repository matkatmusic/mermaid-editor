import { parsePropsLine } from './nodeProps.ts';
import type { NodeProps } from './nodeProps.ts';
import type { EditorEdge, EditorGraph } from './editorTypes.ts';
import { getDeclarationRequirement } from './editorDeclarationRules.ts';
import { buildChoiceId, getNextEditorId } from './sourceEditIds.ts';
import type { DeclarationLine } from './editorGraphParseDeclarations.ts';

export function validateReferencesAreDeclared(references: Map<string, number>, declLines: Map<string, DeclarationLine>, subgraphIds: Set<string>, multiLineIds: Set<string>, problems: string[]) {
    for (const [id, lineIndex] of references) {
        const isSubgraphId = subgraphIds.has(id);
        if (isSubgraphId)
            continue;
        const isUndeclared = !declLines.has(id);
        const isMultiLineId = multiLineIds.has(id);
        const isUndeclaredMultiLineId = isUndeclared && isMultiLineId;
        if (isUndeclaredMultiLineId)
            continue;
        if (isUndeclared)
            problems.push(`Line ${lineIndex + 1}: id "${id}" must be declared on its own standalone line and ${getDeclarationRequirement(id)}.`);
    }
}

function collectBlockExits(edges: EditorEdge[], subgraphIds: Set<string>) {
    const blockExits = new Map<string, { firstEdgeLineIndex: number; nextIds: Set<string> }>();
    for (const edge of edges) {
        const isBlock = !edge.from.startsWith('Q_');
        if (!isBlock)
            continue;
        const isSubgraphBlock = subgraphIds.has(edge.from);
        if (isSubgraphBlock)
            continue;
        const exit = blockExits.get(edge.from) ?? { firstEdgeLineIndex: edge.lineIndex, nextIds: new Set<string>() };
        exit.nextIds.add(edge.to);
        blockExits.set(edge.from, exit);
    }
    return blockExits;
}

export function validateBlocksLeadToOneNode(edges: EditorEdge[], subgraphIds: Set<string>, problems: string[]) {
    const blockExits = collectBlockExits(edges, subgraphIds);
    for (const [id, exit] of blockExits) {
        const leadsToManyNodes = exit.nextIds.size >= 2;
        if (leadsToManyNodes)
            problems.push(`Line ${exit.firstEdgeLineIndex + 1}: block "${id}" leads to ${exit.nextIds.size} nodes (${[...exit.nextIds].join(', ')}); a block must lead to one node, so the phone view can follow one question at a time.`);
    }
}

function formatArrowLine(fromId: string, label: string | undefined, toId: string): string {
    return label ? `${fromId} -- "${label}" --> ${toId}` : `${fromId} --> ${toId}`;
}

// The arrows that share the line of the bad arrow, so that a replaced line loses none.
function listOtherArrowLines(graph: EditorGraph, badEdge: EditorEdge): string[] {
    const otherArrowLines: string[] = [];
    for (const edge of graph.allEdges) {
        if (edge === badEdge)
            continue;
        if (edge.lineIndex === badEdge.lineIndex)
            otherArrowLines.push(formatArrowLine(edge.from, edge.label, edge.to));
    }
    return otherArrowLines;
}

function buildDecisionToBlockProblem(graph: EditorGraph, edge: EditorEdge): string {
    const choiceId = getNextEditorId(buildChoiceId(edge.from, edge.to.replace(/^B_/, '')), graph);
    const lineNumber = edge.lineIndex + 1;
    const otherArrowLines = listOtherArrowLines(graph, edge);
    let instruction = `Replace the arrow ${edge.from} --> ${edge.to} with:`;
    if (otherArrowLines.length)
        instruction = `Replace line ${lineNumber} with:`;
    // The text of the bad arrow is the answer, so it becomes the text of the new choice.
    return [
        `Line ${lineNumber}: rule violation: missing Choice block between a linked Decision block and Static block.`,
        `A Q_CHOICE block is missing between ${edge.from} and ${edge.to}. ${instruction}`,
        ...otherArrowLines,
        `${choiceId}["${edge.label ?? ''}"]`,
        formatArrowLine(edge.from, undefined, choiceId),
        formatArrowLine(choiceId, undefined, edge.to),
    ].join('\n');
}

export const DECISION_TO_BLOCK_REFUSAL = 'action would produce an invalid diagram: Decision --> Block. Violated Rule: A Choice block must always follow a Decision block';

export function listDecisionToBlockArrows(graph: EditorGraph): EditorEdge[] {
    const decisionToBlockArrows: EditorEdge[] = [];
    for (const edge of graph.allEdges) {
        const isFromDecision = graph.nodes.get(edge.from)?.kind === 'question';
        if (isFromDecision) {
            const isToBlock = graph.nodes.get(edge.to)?.kind === 'block';
            if (isToBlock)
                decisionToBlockArrows.push(edge);
        }
    }
    return decisionToBlockArrows;
}

export function validateDecisionsDoNotLeadToBlocks(graph: EditorGraph, problems: string[]) {
    for (const edge of listDecisionToBlockArrows(graph))
        problems.push(buildDecisionToBlockProblem(graph, edge));
}

function parsePropsLineWithLineNumber(line: string, lineIndex: number): NodeProps | null {
    try {
        return parsePropsLine(line);
    }
    catch (error) {
        throw new SyntaxError(`Line ${lineIndex + 1}: ${(error as Error).message}`, { cause: error });
    }
}

function getPropsLineProblem(props: NodeProps, lineIndex: number, declLines: Map<string, DeclarationLine>, propsById: Map<string, NodeProps>): string | null {
    const isDeclared = declLines.has(props.blockId);
    if (!isDeclared)
        return `Line ${lineIndex + 1}: the props line names "${props.blockId}", which is not declared.`;
    const hasProps = propsById.has(props.blockId);
    if (hasProps)
        return `Line ${lineIndex + 1}: "${props.blockId}" has two props lines; keep one.`;
    return null;
}

export function collectPropsById(lines: string[], declLines: Map<string, DeclarationLine>, problems: string[]): Map<string, NodeProps> {
    const propsById = new Map<string, NodeProps>();
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const props = parsePropsLineWithLineNumber(lines[lineIndex], lineIndex);
        if (!props)
            continue;
        const problem = getPropsLineProblem(props, lineIndex, declLines, propsById);
        if (problem) {
            problems.push(problem);
            continue;
        }
        propsById.set(props.blockId, props);
    }
    return propsById;
}
