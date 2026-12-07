import type { EditorGraph } from './editor-types.ts';
import { parseEditorGraph } from './editorGraphParse.ts';
import { parsePropsLine } from './nodeProps.ts';
import { isCommented } from './class-lines.ts';

export interface SearchMatch { start: number; end: number }

// function findSourceMatches(query: string) {
export function findSourceMatches(source: string, query: string) {
    const matches: SearchMatch[] = [];
    if (query === '')
        return matches;
    const needle = query.toLowerCase();
    // const haystack = codeBox.value.toLowerCase();
    const haystack = source.toLowerCase();
    let start = haystack.indexOf(needle);
    while (start !== -1) {
        matches.push({ start, end: start + needle.length });
        start = haystack.indexOf(needle, start + needle.length);
    }
    return matches;
}

interface NodePart { id: string; start: number; end: number }

function getLineAtMatch(source: string, match: SearchMatch) {
    const lineStart = source.lastIndexOf('\n', match.start - 1) + 1;
    const newlineAfter = source.indexOf('\n', match.start);
    const lineEnd = newlineAfter === -1 ? source.length : newlineAfter;
    const line = source.slice(lineStart, lineEnd);
    return { line, lineStart };
}

function findNodeIdOfPropsLine(line: string, graph: EditorGraph) {
    const propsLine = parsePropsLine(line);
    if (propsLine) {
        const isNode = graph.nodes.has(propsLine.blockId);
        if (isNode)
            return propsLine.blockId;
    }
    return undefined;
}

function getPartEnds(line: string, arrows: RegExpMatchArray[]) {
    const partEnds: number[] = [];
    for (const arrow of arrows)
        partEnds.push(arrow.index!);
    partEnds.push(line.length);
    return partEnds;
}

function findNodeIdOfPartText(partText: string, graph: EditorGraph) {
    const idMatch = partText.match(/^\s*(?:\|[^|]*\|)?\s*([A-Za-z_][A-Za-z0-9_]*)/);
    if (idMatch) {
        const isNode = graph.nodes.has(idMatch[1]);
        if (isNode)
            return idMatch[1];
    }
    return undefined;
}

function findNodePartsOfLine(line: string, graph: EditorGraph) {
    const parts: NodePart[] = [];
    let partStart = 0;
    const arrows = [...line.matchAll(/-->|---|==>|-\.->/g)];
    const partEnds = getPartEnds(line, arrows);
    for (let i = 0; i < partEnds.length; i++) {
        const partText = line.slice(partStart, partEnds[i]);
        const id = findNodeIdOfPartText(partText, graph);
        if (id)
            parts.push({ id, start: partStart, end: partEnds[i] });
        if (i < arrows.length)
            partStart = arrows[i].index! + arrows[i][0].length;
    }
    return parts;
}

function findPartIdAtOffset(parts: NodePart[], matchOffset: number) {
    for (const part of parts) {
        const isMatchInsidePart = matchOffset >= part.start && matchOffset < part.end;
        if (isMatchInsidePart)
            return part.id;
    }
    return parts[0]?.id;
}

// Each node part of a line is the text between two arrows, from the node name to the end of its text.
// function findNodeIdAtMatch(graph: EditorGraph, match: SearchMatch) {
export function findNodeIdAtMatch(source: string, graph: EditorGraph, match: SearchMatch) {
    // const source = codeBox.value;
    const { line, lineStart } = getLineAtMatch(source, match);
    const propsNodeId = findNodeIdOfPropsLine(line, graph);
    if (propsNodeId)
        return propsNodeId;
    // A comment line draws nothing. Props lines are checked first, because they hold live settings.
    const isLineCommented = isCommented(line);
    if (isLineCommented)
        return undefined;
    const parts = findNodePartsOfLine(line, graph);
    return findPartIdAtOffset(parts, match.start - lineStart);
}

function getWrappedIndex(fromIndex: number, offset: number, step: 1 | -1, length: number) {
    const unwrapped = fromIndex + offset * step;
    return ((unwrapped % length) + length) % length;
}

// The first match at or after the index, in the step's direction, whose block is on screen.
// A match that names no block counts. undefined means every match is in a hidden block.
// function findShownMatchIndex(fromIndex: number, step: 1 | -1) {
export function findShownMatchIndex(source: string, searchMatches: SearchMatch[], fromIndex: number, step: 1 | -1, isDrawn: (id: string) => boolean) {
    // const { graph, problems } = parseEditorGraph(codeBox.value);
    const { graph, problems } = parseEditorGraph(source);
    for (let offset = 0; offset < searchMatches.length; offset++) {
        const index = getWrappedIndex(fromIndex, offset, step, searchMatches.length);
        if (problems.length)
            return index;
        // const id = findNodeIdAtMatch(graph, searchMatches[index]);
        const id = findNodeIdAtMatch(source, graph, searchMatches[index]);
        if (!id)
            return index;
        // if (isNodeDrawn(id))
        const isIdDrawn = isDrawn(id);
        if (isIdDrawn)
            return index;
    }
    return undefined;
}
