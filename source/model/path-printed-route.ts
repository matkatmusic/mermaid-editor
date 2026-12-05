import { getChoicesOf } from './route-edges.ts';
import { formatPathNumber, listDigitMaximums, computeDigitPath } from './path-diagram.ts';
import type { PathDiagram } from './path-diagram.ts';
import type { FilteredRouteView } from './filtered-route-view-model.ts';

// The printed part of a path: up to toId, or up to the last decision's choice.
export function findPrintedRoute(diagram: PathDiagram, digits: number[], toId: string | undefined): string[] {
    const { pathIds } = computeDigitPath(diagram, digits);
    if (toId !== undefined) {
        const toPlace = pathIds.indexOf(toId);
        if (toPlace === -1)
            throw new Error(`Block ${toId} is not on path ${formatPathNumber(digits)}`);
        return pathIds.slice(0, toPlace + 1);
    }
    for (let place = pathIds.length - 2; place >= 0; place--) {
        const isDecision = diagram.decisionIds.includes(pathIds[place]);
        if (isDecision)
            return pathIds.slice(0, place + 2);
    }
    // A path with no decision is printed whole.
    return pathIds;
}

function listZeroDigits(diagram: PathDiagram, routeIds: string[]): number[] {
    const digits: number[] = [diagram.startIds.indexOf(routeIds[0])];
    for (const _id of diagram.decisionIds) {
        digits.push(0);
    }
    return digits;
}

function setRouteChoiceDigits(diagram: PathDiagram, routeIds: string[], digits: number[]): void {
    const setPositions = new Set<number>();
    for (let place = 0; place + 1 < routeIds.length; place++) {
        const position = diagram.decisionIds.indexOf(routeIds[place]) + 1;
        if (position === 0)
            continue;
        // The first visit of a decision sets its digit.
        const isAlreadySet = setPositions.has(position);
        if (isAlreadySet)
            continue;
        setPositions.add(position);
        digits[position] = getChoicesOf(routeIds[place], diagram.edges).indexOf(routeIds[place + 1]);
    }
}

// The path number whose walk starts with the route, or null when no number draws it.
// export function findRouteDigits(diagram: PathDiagram, routeIds: string[]): number[] {
export function findRouteDigits(diagram: PathDiagram, routeIds: string[]): number[] | null {
    const digits = listZeroDigits(diagram, routeIds);
    setRouteChoiceDigits(diagram, routeIds, digits);
    // const noNumber = `No path number draws this route: ${routeIds.join(' ')}`;
    if (digits[0] === -1)
        // throw new Error(noNumber);
        return null;
    const { pathIds } = computeDigitPath(diagram, digits);
    for (const [place, id] of routeIds.entries()) {
        if (pathIds[place] !== id)
            // throw new Error(noNumber);
            return null;
    }
    return digits;
}

// The view's number in this diagram. A digit that names no choice any more becomes 0.
export function listViewDigits(view: FilteredRouteView, diagram: PathDiagram): number[] {
    const maximums = listDigitMaximums(diagram);
    const storedDigits: number[] = [view.startDigit];
    for (const id of diagram.decisionIds) {
        storedDigits.push(view.decisionDigits[id] ?? 0);
    }
    const digits: number[] = [];
    for (const [i, digit] of storedDigits.entries()) {
        const isOutOfRange = digit > maximums[i];
        digits.push(isOutOfRange ? 0 : digit);
    }
    return digits;
}
