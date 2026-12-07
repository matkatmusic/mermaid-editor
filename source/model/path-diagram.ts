/* eslint-disable check-file/filename-naming-convention -- many files import path-diagram.ts by this name, and a rename would edit files outside this job */
import type { Edge, EditorGraph } from './editor-types.ts';
import { findRoots } from './pathWalk.ts';
import { getChoicesOf, findUnusedChoices } from './routeEdges.ts';

export interface PathDiagram {
    startIds: string[];
    edges: Edge[];
    // The decisions in file order: one path digit each, after the start block digit.
    decisionIds: string[];
}

export interface DigitPath {
    pathIds: string[];
    // The digits of this path; a decision that the path does not reach shows 0.
    digits: number[];
}

// The largest value of each digit: the start block first, then each decision.
export function listDigitMaximums(diagram: PathDiagram): number[] {
    if (!diagram.startIds.length)
        throw new Error('The diagram has no path from a start block');
    // One hex digit holds this many choices.
    const maxChoices = 16;
    const counts = [diagram.startIds.length];
    for (const decisionId of diagram.decisionIds)
        counts.push(getChoicesOf(decisionId, diagram.edges).length);
    const maximums: number[] = [];
    for (const count of counts) {
        if (count > maxChoices)
            throw new Error(`A path digit holds ${maxChoices} choices; the diagram needs ${count}`);
        maximums.push(Math.max(count - 1, 0));
    }
    return maximums;
}

function findNextPathId(diagram: PathDiagram, digits: number[], reachedDigits: number[], current: string, unusedChoices: string[]): string {
    const position = diagram.decisionIds.indexOf(current) + 1;
    if (position === 0)
        return unusedChoices[0];
    reachedDigits[position] = digits[position];
    const namedChoice = getChoicesOf(current, diagram.edges)[digits[position]];
    const isNamedChoiceUnused = unusedChoices.includes(namedChoice);
    if (isNamedChoiceUnused)
        return namedChoice;
    return unusedChoices[0];
}

export function computeDigitPath(diagram: PathDiagram, digits: number[]): DigitPath {
    const reachedDigits = Array<number>(digits.length).fill(0);
    reachedDigits[0] = digits[0];
    const pathIds = [diagram.startIds[digits[0]]];
    const usedEdges = new Set<string>();
    for (;;) {
        const current = pathIds[pathIds.length - 1];
        const unusedChoices = findUnusedChoices(current, usedEdges, diagram.edges);
        if (!unusedChoices.length)
            return { pathIds, digits: reachedDigits };
        const next = findNextPathId(diagram, digits, reachedDigits, current, unusedChoices);
        usedEdges.add(`${current}->${next}`);
        pathIds.push(next);
    }
}

export function buildPathDiagram(graph: EditorGraph): PathDiagram {
    const edges: Edge[] = [];
    for (const edge of graph.edges)
        edges.push([edge.from, edge.to]);
    const decisionIds: string[] = [];
    for (const node of graph.nodes.values()) {
        const isDecision = node.kind === 'question';
        if (isDecision)
            decisionIds.push(node.id);
    }
    return { startIds: findRoots(edges), edges, decisionIds };
}

export function formatPathNumber(digits: number[]): string {
    const hexDigits: string[] = [];
    for (const digit of digits)
        hexDigits.push(digit.toString(16).toUpperCase());
    return `0x${hexDigits.join('')}`;
}

export function parsePathNumber(text: string, diagram: PathDiagram): number[] {
    const maximums = listDigitMaximums(diagram);
    const badNumber = `Bad path number "${text}": write 0x and ${maximums.length} hex digits`;
    const pathNumberPattern = /^0x[0-9a-f]+$/i;
    const isPathNumber = pathNumberPattern.test(text);
    if (!isPathNumber)
        throw new Error(badNumber);
    const digits: number[] = [];
    for (const character of text.slice(2))
        digits.push(parseInt(character, 16));
    if (digits.length !== maximums.length)
        throw new Error(badNumber);
    validateDigitsWithinMaximums(text, digits, maximums);
    return digits;
}

function validateDigitsWithinMaximums(text: string, digits: number[], maximums: number[]): void {
    for (const [index, digit] of digits.entries()) {
        if (digit > maximums[index])
            throw new Error(`Bad path number "${text}": digit ${index + 1} is ${digit}, and the largest is ${maximums[index]}`);
    }
}
