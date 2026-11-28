import type { EditorGraph } from './editor-types.ts';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { parsePropsLine } from './node-props.ts';
import { CLASSDEF_LINE_RE, CLASS_LINE_RE, isCommented } from './class-lines.ts';

export type SearchMatch = { start: number; end: number };

// Why the diagram draws no block for a search match.
// A const object, because erasableSyntaxOnly in tsconfig.json refuses enum syntax.
export const NotInDiagramReason = {
    Comment: "comment",
    HiddenByViewType: "hidden by view type",
    ClassLine: "class line",
    StyleLine: "style line",
    SubgraphLine: "subgraph line",
    NotABlock: "not a block",
} as const;
export type NotInDiagramReason = (typeof NotInDiagramReason)[keyof typeof NotInDiagramReason];

// For a match that names no block.
export function findNoBlockReason(source: string, match: SearchMatch) {
    const lineIndex = source.slice(0, match.start).split('\n').length - 1;
    const line = source.split('\n')[lineIndex].trim();
    if (isCommented(line))
        return NotInDiagramReason.Comment;
    if (CLASS_LINE_RE.test(line))
        return NotInDiagramReason.ClassLine;
    if (CLASSDEF_LINE_RE.test(line))
        return NotInDiagramReason.ClassLine;
    if (line.startsWith('style '))
        return NotInDiagramReason.StyleLine;
    if (line.startsWith('subgraph '))
        return NotInDiagramReason.SubgraphLine;
    return NotInDiagramReason.NotABlock;
}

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

// Each node part of a line is the text between two arrows, from the node name to the end of its text.
// function findNodeIdAtMatch(graph: EditorGraph, match: SearchMatch) {
export function findNodeIdAtMatch(source: string, graph: EditorGraph, match: SearchMatch) {
    // const source = codeBox.value;
    const lineStart = source.lastIndexOf('\n', match.start - 1) + 1;
    const newlineAfter = source.indexOf('\n', match.start);
    const lineEnd = newlineAfter === -1 ? source.length : newlineAfter;
    const line = source.slice(lineStart, lineEnd);
    const matchOffset = match.start - lineStart;
    const propsLine = parsePropsLine(line);
    if (propsLine) {
        const isNode = graph.nodes.has(propsLine.blockId);
        if (isNode)
            return propsLine.blockId;
    }
    // A comment line draws nothing, even when it names a block. A props line holds live settings, so it is checked first.
    if (isCommented(line))
        return undefined;
    const parts: { id: string; start: number; end: number }[] = [];
    let partStart = 0;
    const arrows = [...line.matchAll(/-->|---|==>|-\.->/g)];
    const partEnds = [...arrows.map((arrow) => arrow.index!), line.length];
    for (let i = 0; i < partEnds.length; i++) {
        const partText = line.slice(partStart, partEnds[i]);
        const idMatch = partText.match(/^\s*(?:\|[^|]*\|)?\s*([A-Za-z_][A-Za-z0-9_]*)/);
        if (idMatch) {
            const isNode = graph.nodes.has(idMatch[1]);
            if (isNode)
                parts.push({ id: idMatch[1], start: partStart, end: partEnds[i] });
        }
        if (i < arrows.length)
            partStart = arrows[i].index! + arrows[i][0].length;
    }
    for (const part of parts) {
        const isMatchInsidePart = matchOffset >= part.start && matchOffset < part.end;
        if (isMatchInsidePart)
            return part.id;
    }
    return parts[0]?.id;
}

// The first match at or after the index, in the step's direction, whose block is on screen.
// A match that names no block counts. undefined means every match is in a hidden block.
// function findShownMatchIndex(fromIndex: number, step: 1 | -1) {
export function findShownMatchIndex(source: string, searchMatches: SearchMatch[], fromIndex: number, step: 1 | -1, isDrawn: (id: string) => boolean) {
    // const { graph, problems } = parseEditorGraph(codeBox.value);
    const { graph, problems } = parseEditorGraph(source);
    for (let offset = 0; offset < searchMatches.length; offset++) {
        const unwrapped = fromIndex + offset * step;
        const index = ((unwrapped % searchMatches.length) + searchMatches.length) % searchMatches.length;
        if (problems.length)
            return index;
        // const id = findNodeIdAtMatch(graph, searchMatches[index]);
        const id = findNodeIdAtMatch(source, graph, searchMatches[index]);
        if (!id)
            return index;
        // if (isNodeDrawn(id))
        if (isDrawn(id))
            return index;
    }
    return undefined;
}
