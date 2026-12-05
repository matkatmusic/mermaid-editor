import { parsePropsLine } from './node-props.ts';
import type { NodeProps } from './node-props.ts';
import type { EditorEdge } from './editor-types.ts';
import { getDeclarationRequirement } from './editor-declaration-rules.ts';
import type { DeclarationLine } from './editor-graph-parse-declarations.ts';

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
