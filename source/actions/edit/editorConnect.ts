import { buildSourceWithAssignedClass } from '../../model/classAssignment.ts';
import { buildLineWithoutClassMarks, listClassMarks } from '../../model/classMarks.ts';
import { buildSourceWithLinesReplaced } from '../../model/sourceEditLinesReplaced.ts';
import { replaceOutgoing } from '../../model/sourceEditOutgoing.ts';
import type { EditorEdge, EditorGraph } from '../../model/editorTypes.ts';
import type { ArrowMove } from './editorDetachMerge.ts';

export function buildSourceWithArrowAdded(graph: EditorGraph, fromId: string, toId: string) {
    const newLines = [`  ${fromId} --> ${toId}`];
    return buildSourceWithLinesReplaced(graph, new Set<number>(), newLines);
}

// A static block leads to one node, so a link from it replaces its arrow to another node.
export function findArrowReplacedByLink(graph: EditorGraph, fromId: string, toId: string) {
    // A choice leads to one node too. Only a decision leads to many.
    const isDecision = graph.nodes.get(fromId)!.kind === 'question';
    if (isDecision)
        return undefined;
    for (const edge of graph.allEdges) {
        const startsAtFromNode = edge.from === fromId;
        const endsAtOtherNode = edge.to !== toId;
        const isReplacedArrow = startsAtFromNode && endsAtOtherNode;
        if (isReplacedArrow)
            return edge;
    }
    return undefined;
}

export function isAlreadyLinked(graph: EditorGraph, fromId: string, toId: string) {
    for (const edge of graph.allEdges) {
        const startsAtFromNode = edge.from === fromId;
        const endsAtToNode = edge.to === toId;
        const isLinkingArrow = startsAtFromNode && endsAtToNode;
        if (isLinkingArrow)
            return true;
    }
    return false;
}

export function buildSourceWithNodesLinked(graph: EditorGraph, fromId: string, toId: string) {
    const replacedArrow = findArrowReplacedByLink(graph, fromId, toId);
    if (replacedArrow)
        return replaceOutgoing(fromId, toId, graph);
    return buildSourceWithArrowAdded(graph, fromId, toId);
}

function buildArrowLine(fromId: string, toId: string, label: string | undefined) {
    const arrowText = label ? `-- "${label}" -->` : '-->';
    return `  ${fromId} ${arrowText} ${toId}`;
}

function buildArrowLines(lineArrows: EditorEdge[], movedArrow: EditorEdge, newEndId: string) {
    const arrowLines: string[] = [];
    for (const edge of lineArrows) {
        const endId = edge === movedArrow ? newEndId : edge.to;
        arrowLines.push(buildArrowLine(edge.from, endId, edge.label));
    }
    return arrowLines.join('\n');
}

// The arrow keeps its text and its place, so Merge after Detach gives the first text again.
export function buildSourceWithArrowMoved(graph: EditorGraph, move: ArrowMove) {
    const { arrow, newEndId } = move;
    const lines = graph.lines.slice();
    // A ":::" mark colors its own block, so it must not move to the new end of the arrow.
    const marks = listClassMarks(lines[arrow.lineIndex]);
    lines[arrow.lineIndex] = buildLineWithoutClassMarks(lines[arrow.lineIndex], () => true);
    const lineArrows: EditorEdge[] = [];
    for (const edge of graph.allEdges) {
        if (edge.lineIndex === arrow.lineIndex)
            lineArrows.push(edge);
    }
    if (lineArrows.length === 1)
        lines[arrow.lineIndex] = lines[arrow.lineIndex].replace(new RegExp(`${arrow.to}(?!.*\\w)`), newEndId);
    else
        lines[arrow.lineIndex] = buildArrowLines(lineArrows, arrow, newEndId);
    let source = lines.join('\n');
    for (const { nodeId, className } of marks)
        source = buildSourceWithAssignedClass(source, nodeId, className);
    return source;
}

// Shift-click linking is off: the Link button of the multiple-node inspector adds an arrow.
