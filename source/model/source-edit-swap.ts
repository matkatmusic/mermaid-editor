import type { EditorGraph } from './editor-types.ts';

// The odd parts of a split arrow line are the arrows with their texts.
function getArrowPartsPattern() {
    return /(\s--\s(?:"[^"]*"|.+?)\s-->\s|\s-->)/;
}

function replaceSwappedIdsInArrowLine(line: string, firstId: string, secondId: string) {
    const swappedIdPattern = new RegExp(`(?<![\\w-])(${firstId}|${secondId})(?![\\w-])`, 'g');
    function getOtherId(id: string) {
        return id === firstId ? secondId : firstId;
    }
    const parts = line.split(getArrowPartsPattern());
    for (let partIndex = 0; partIndex < parts.length; partIndex += 2)
        parts[partIndex] = parts[partIndex].replace(swappedIdPattern, getOtherId);
    return parts.join('');
}

// Each block takes the arrows of the other. Declaration, props and class lines stay.
export function buildSourceWithNodesSwapped(graph: EditorGraph, firstId: string, secondId: string) {
    const lines = graph.lines.slice();
    const arrowLineIndexes = new Set<number>();
    for (const edge of graph.allEdges)
        arrowLineIndexes.add(edge.lineIndex);
    for (const lineIndex of arrowLineIndexes)
        lines[lineIndex] = replaceSwappedIdsInArrowLine(lines[lineIndex], firstId, secondId);
    return lines.join('\n');
}
