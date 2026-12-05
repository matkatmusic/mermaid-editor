// import type { Edge } from '../app/dom.ts';
import type { EditorGraph, Edge } from './editor-types.ts';
import { buildPathDiagram } from './path-diagram.ts';
import { collectDownstreamEdges } from './route-edges.ts';

export type FilteredRouteViewKind = 'onePath' | 'downstream';

export interface FilteredRouteView {
    kind: FilteredRouteViewKind;
    // anchorId: string | null;
    // The downstream view's filter clicks in click order; empty in the one-path view.
    clickedIds: string[];
    // The earlier click lists, oldest first, for the Back button.
    clickHistory: string[][];
    // // null is the downstream view of all paths.
    // pathNumber: number | null;
    // The one-path view's number: which start block, then one choice index for each decision.
    startDigit: number;
    decisionDigits: Record<string, number>;
    pathIds: string[] | null;
    shownNodeIds: string[];
    protectedIds: string[];
}

export type ViewEdit = 'removeNode' | 'removeChoices' | 'changeDestination' | 'connectNodes' | 'addStandaloneBlock' | 'addStaticAfter' | 'insertStaticAfter' | 'addChoice';


// A view limits edits, but the downstream view does not before its first filter click.
export function isViewLimitingEdits(view: FilteredRouteView | null): view is FilteredRouteView {
    if (!view)
        return false;
    if (view.kind === 'onePath')
        return true;
    return view.clickedIds.length > 0;
}

// False when no start block leads through the clicked blocks, in the order of the clicks.
export function isViewRoutePresent(view: FilteredRouteView, graph: EditorGraph): boolean {
    const { startIds, edges } = buildPathDiagram(graph);
    if (!startIds.length)
        return false;
    if (view.kind === 'onePath')
        return true;
    return isEveryClickReached(view.clickedIds, startIds, edges);
}

function isEveryClickReached(clickedIds: string[], startIds: string[], edges: Edge[]): boolean {
    let fromIds = startIds;
    for (const clickedId of clickedIds) {
        const reachedIds = collectReachedIds(fromIds, edges);
        const isClickedIdReached = reachedIds.includes(clickedId);
        if (!isClickedIdReached)
            return false;
        fromIds = [clickedId];
    }
    return true;
}

// The blocks themselves plus every block downstream of them.
function collectReachedIds(fromIds: string[], edges: Edge[]): string[] {
    const reachedIds = [...fromIds];
    for (const fromId of fromIds) {
        const downstreamEdges = collectDownstreamEdges(fromId, edges);
        for (const [, to] of downstreamEdges)
            reachedIds.push(to);
    }
    return reachedIds;
}

function findAddChoiceRefusal(view: FilteredRouteView): string | null {
    if (view.kind === 'onePath')
        return 'Show the full diagram to add a choice.';
    return null;
}

function findInsertStaticAfterRefusal(view: FilteredRouteView, graph: EditorGraph, nodeId: string): string | null {
    const nodeKind = graph.nodes.get(nodeId)!.kind;
    if (nodeKind !== 'choice')
        return null;
    const isOnShownPath = view.protectedIds.includes(nodeId);
    if (!isOnShownPath)
        return 'This choice is not on the shown path.';
    return null;
}

function isEndOfShownPath(view: FilteredRouteView, graph: EditorGraph, nodeId: string): boolean {
    if (view.pathIds)
        return view.pathIds[view.pathIds.length - 1] === nodeId;
    for (const edge of graph.edges) {
        const isEdgeFromNode = edge.from === nodeId;
        if (isEdgeFromNode)
            return false;
    }
    return true;
}

function findRemoveNodeRefusal(view: FilteredRouteView, graph: EditorGraph, nodeId: string): string | null {
    const kind = graph.nodes.get(nodeId)!.kind;
    if (kind === 'question')
        return 'Show the full diagram to remove a decision.';
    if (kind === 'choice') {
        const isOnShownPath = view.protectedIds.includes(nodeId);
        if (isOnShownPath)
            return 'This choice is on the shown path.';
        return null;
    }
    const isLastBlockOfPath = isEndOfShownPath(view, graph, nodeId);
    if (isLastBlockOfPath)
        return 'This is the last block of the path.';
    return null;
}

// The reason an edit is refused while a view is on; null means the edit is allowed.
export function findViewEditRefusal(view: FilteredRouteView | null, graph: EditorGraph, edit: ViewEdit, nodeId: string | null): string | null {
    // if (!view)
    //     return null;
    const isLimitingEdits = isViewLimitingEdits(view);
    if (!isLimitingEdits)
        return null;
    if (edit === 'addChoice')
        return findAddChoiceRefusal(view);
    if (edit === 'insertStaticAfter')
        return findInsertStaticAfterRefusal(view, graph, nodeId!);
    if (edit !== 'removeNode')
        return 'Show the full diagram to make this change.';
    return findRemoveNodeRefusal(view, graph, nodeId!);
}

function collectClicksBeforePlace(clickedIds: string[], routeIds: string[], nodePlace: number): string[] {
    const keptIds: string[] = [];
    let place = -1;
    for (const clickedId of clickedIds) {
        place = routeIds.indexOf(clickedId, place + 1);
        if (place >= nodePlace)
            break;
        keptIds.push(clickedId);
    }
    return keptIds;
}

// The click list after a click; a click on the drawn route drops the clicks from that place on.
export function addFilterClick(clickedIds: string[], routeIds: string[], nodeId: string): string[] {
    if (clickedIds[clickedIds.length - 1] === nodeId)
        return clickedIds;
    const nodePlace = routeIds.indexOf(nodeId);
    if (nodePlace === -1)
        return [...clickedIds, nodeId];
    const keptIds = collectClicksBeforePlace(clickedIds, routeIds, nodePlace);
    return [...keptIds, nodeId];
}

// The last decision on the one path off its first choice; the start digit does not count.
export function findUndoDecisionId(view: FilteredRouteView, graph: EditorGraph): string | undefined {
    const answeredIds: string[] = [];
    for (const id of view.protectedIds.slice(0, -1)) {
        const isQuestion = graph.nodes.get(id)!.kind === 'question';
        if (isQuestion)
            answeredIds.push(id);
    }
    const changedIds: string[] = [];
    for (const id of answeredIds) {
        const isChanged = view.decisionDigits[id] !== 0;
        if (isChanged)
            changedIds.push(id);
    }
    return changedIds[changedIds.length - 1];
}
