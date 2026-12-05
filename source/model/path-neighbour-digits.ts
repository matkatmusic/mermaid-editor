import { listDigitMaximums } from './path-diagram.ts';
import type { PathDiagram } from './path-diagram.ts';
import { getChoicesOf, findUnusedChoices } from './route-edges.ts';

type ChosenDigits = (number | undefined)[];

interface NeighbourSearch {
    diagram: PathDiagram;
    digits: number[];
    step: 1 | -1;
    maximums: number[];
    nearest: number[] | null;
}

// Positive when a is the larger number; the leftmost digit counts most.
function compareDigits(a: number[], b: number[]) {
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i])
            return a[i] - b[i];
    }
    return 0;
}

function listDigitsClosestFirst(digitCount: number, step: 1 | -1): number[] {
    const digits: number[] = [];
    for (let digit = 0; digit < digitCount; digit++) {
        digits.push(digit);
    }
    if (step === -1)
        digits.reverse();
    return digits;
}

function fillUnchosenDigits(chosen: ChosenDigits, maximums: number[], fillWithMaximum: boolean): number[] {
    const filled: number[] = [];
    for (const [index, maximum] of maximums.entries()) {
        const unchosenDigit = fillWithMaximum ? maximum : 0;
        filled.push(chosen[index] ?? unchosenDigit);
    }
    return filled;
}

function isNotCloserThanNearest(search: NeighbourSearch, candidate: number[]): boolean {
    if (!search.nearest)
        return false;
    const comparison = compareDigits(candidate, search.nearest) * search.step;
    return comparison >= 0;
}

// True when no path with these chosen digits can lie between the given number and the nearest one found.
function isOutOfRange(search: NeighbourSearch, chosen: ChosenDigits): boolean {
    const lowest = fillUnchosenDigits(chosen, search.maximums, false);
    const highest = fillUnchosenDigits(chosen, search.maximums, true);
    const farthest = search.step === 1 ? highest : lowest;
    const closest = search.step === 1 ? lowest : highest;
    const farthestComparison = compareDigits(farthest, search.digits) * search.step;
    if (farthestComparison <= 0)
        return true;
    return isNotCloserThanNearest(search, closest);
}

function storeIfNearer(search: NeighbourSearch, chosen: ChosenDigits) {
    const found = fillUnchosenDigits(chosen, search.maximums, false);
    const foundComparison = compareDigits(found, search.digits) * search.step;
    if (foundComparison <= 0)
        return;
    const isFoundNotCloser = isNotCloserThanNearest(search, found);
    if (isFoundNotCloser)
        return;
    search.nearest = found;
}

// Returns the next id to walk to, or null when the walk ended or branched into a search of its own.
function searchNextDecisionId(search: NeighbourSearch, decisionId: string, position: number, unusedChoices: string[], usedEdges: Set<string>, chosen: ChosenDigits): string | null {
    const chosenDigit = chosen[position];
    if (chosenDigit === undefined) {
        searchEachDigit(search, decisionId, position, usedEdges, chosen);
        return null;
    }
    const namedChoice = getChoicesOf(decisionId, search.diagram.edges)[chosenDigit];
    const isNamedChoiceUnused = unusedChoices.includes(namedChoice);
    if (isNamedChoiceUnused)
        return namedChoice;
    return unusedChoices[0];
}

function searchNextId(search: NeighbourSearch, current: string, usedEdges: Set<string>, chosen: ChosenDigits): string | null {
    const unusedChoices = findUnusedChoices(current, usedEdges, search.diagram.edges);
    if (!unusedChoices.length) {
        storeIfNearer(search, chosen);
        return null;
    }
    const position = search.diagram.decisionIds.indexOf(current) + 1;
    if (position === 0)
        return unusedChoices[0];
    return searchNextDecisionId(search, current, position, unusedChoices, usedEdges, chosen);
}

function searchFrom(search: NeighbourSearch, startId: string, usedEdges: Set<string>, chosen: ChosenDigits) {
    let current: string | null = startId;
    while (current !== null) {
        const next = searchNextId(search, current, usedEdges, chosen);
        if (next !== null)
            usedEdges.add(`${current}->${next}`);
        current = next;
    }
}

// The first visit of a decision: search every digit it can have, the closest first.
function searchEachDigit(search: NeighbourSearch, decisionId: string, position: number, usedEdges: Set<string>, chosen: ChosenDigits) {
    const digitCount = getChoicesOf(decisionId, search.diagram.edges).length;
    const values = listDigitsClosestFirst(digitCount, search.step);
    for (const digit of values) {
        const branchChosen = [...chosen];
        branchChosen[position] = digit;
        const isBranchOutOfRange = isOutOfRange(search, branchChosen);
        if (isBranchOutOfRange)
            continue;
        searchFrom(search, decisionId, new Set(usedEdges), branchChosen);
    }
}

// The nearest path number after (step 1) or before (step -1) the given one, or null.
export function findNeighbourDigits(diagram: PathDiagram, digits: number[], step: 1 | -1): number[] | null {
    const search: NeighbourSearch = { diagram, digits, step, maximums: listDigitMaximums(diagram), nearest: null };
    const startDigits = listDigitsClosestFirst(diagram.startIds.length, step);
    for (const startDigit of startDigits) {
        const isStartOutOfRange = isOutOfRange(search, [startDigit]);
        if (isStartOutOfRange)
            continue;
        searchFrom(search, diagram.startIds[startDigit], new Set(), [startDigit]);
    }
    return search.nearest;
}
