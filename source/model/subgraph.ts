import type { EditorGraph } from './editor-types.ts';
// import { trimEditorQuotes } from './editor-parse.ts';
// import { listSubgraphIds, trimEditorQuotes } from './editor-parse.ts';
import { ID_PATTERN, listSubgraphIds, parseSubgraphLine, trimEditorQuotes } from './editor-parse.ts';
import { CLASS_LINE_RE } from './class-lines.ts';
import { parseEditorGraph } from './editor-graph-parse.ts';

export const SUBGRAPH_PREFIX = 'SG_';

export interface Subgraph {
    id: string;
    // The title as the source line holds it, without quotes. A line with no [title] draws the id as its title.
    label: string;
    lineIndex: number;
}

// const INVISIBLE_LINK_LINE_RE = /^\s*[A-Za-z0-9_]+\s*~~~/;
// A leading "<", or a leading "x" or "o" after a space, is part of the link.
const LINK_HEAD = '(?:<|(?<=\\s)[xo](?=[-=.]))?';
const LINK_TEXT = '(?:"[^"]*"|[^"])*?';
// One match per piece of a link line, so that an id in a quote, a label or a link text never counts.
const LINK_LINE_PIECE_RE = new RegExp([
    '"[^"]*"',
    '\\|(?:"[^"]*"|[^"|])*\\|',
    '[\\[({](?:"[^"]*"|[^"\\])}])*[\\])}]+',
    ':::\\s*[A-Za-z0-9_-]+',
    '[A-Za-z0-9_]+@(?!\\{)',
    // The links with a text come first, then the plain links.
    `(?<link>${LINK_HEAD}(?:--(?![-xo>])${LINK_TEXT}--+[-xo>]|==(?![=xo>])${LINK_TEXT}==+[=xo>]|-\\.(?![-.])${LINK_TEXT}\\.+-[xo>]?|--+[-xo>]|==+[=xo>]|-?\\.+-[xo>]?|~~~+))`,
    // '(?<id>[A-Za-z0-9_]+)',
    `(?<id>${ID_PATTERN})`,
].join('|'), 'g');
// const SUBGRAPH_LINE_RE =/^\s*subgraph\s+([A-Za-z0-9_]+)\s*(?:\[(.*)\])?\s*$/;
// A title with one of these characters needs quotes, or Mermaid refuses the line.
const NEEDS_QUOTES_RE = /[()\[\]{}|<>]/;

export function findSubgraph(lines: string[], id: string): Subgraph | undefined {
    for (const [lineIndex, line] of lines.entries()) {
        // const match = line.match(SUBGRAPH_LINE_RE);
        // if (!match)
        //     continue;
        // if (match[1] !== id)
        //     continue;
        // const label = match[2] === undefined ? id : trimEditorQuotes(match[2]);
        const subgraphLine = parseSubgraphLine(line);
        if (!subgraphLine)
            continue;
        if (subgraphLine.id !== id)
            continue;
        const label = subgraphLine.title === undefined ? id : trimEditorQuotes(subgraphLine.title);
        return { id, label, lineIndex };
    }
    return undefined;
}

export function buildSubgraphTitledSource(lines: string[], subgraph: Subgraph, label: string) {
    const quotedLabel = NEEDS_QUOTES_RE.test(label) ? `"${label}"` : label;
    const title = label ? ` [${quotedLabel}]` : '';
    const indent = lines[subgraph.lineIndex].match(/^\s*/)![0];
    const newLines = lines.slice();
    newLines[subgraph.lineIndex] = `${indent}subgraph ${subgraph.id}${title}`;
    return newLines.join('\n');
}

// Old id to new id, for each subgraph id with no SG_ prefix. A taken id gets a number: SG_menu_2.
export function findSubgraphPrefixRenames(lines: string[]) {
    const usedIds = listSubgraphIds(lines);
    const renames = new Map<string, string>();
    for (const id of listSubgraphIds(lines)) {
        if (id.startsWith(SUBGRAPH_PREFIX))
            continue;
        let newId = SUBGRAPH_PREFIX + id;
        for (let number = 2; usedIds.has(newId); number++)
            newId = `${SUBGRAPH_PREFIX}${id}_${number}`;
        usedIds.add(newId);
        renames.set(id, newId);
    }
    return renames;
}

export function buildSubgraphPrefixedSource(source: string, renames: Map<string, string>) {
    let prefixedSource = source;
    // for (const [oldId, newId] of renames)
    //     prefixedSource = buildSubgraphRenamedSource(parseEditorGraph(prefixedSource).graph, oldId, newId);
    for (const [oldId, newId] of renames) {
        const graph = parseEditorGraph(prefixedSource).graph;
        const oldLine = graph.lines[findSubgraph(graph.lines, oldId)!.lineIndex];
        prefixedSource = buildSubgraphRenamedSource(graph, oldId, newId);
        // A box with no [title] draws its id, so the old id becomes the title.
        // const hasNoTitle = !oldLine.includes('[');
        const hasNoTitle = parseSubgraphLine(oldLine)!.title === undefined;
        if (hasNoTitle) {
            const renamedLines = prefixedSource.split('\n');
            prefixedSource = buildSubgraphTitledSource(renamedLines, findSubgraph(renamedLines, newId)!, oldId);
        }
    }
    return prefixedSource;
}

function buildLineWithRenamedLinkEnds(line: string, oldId: string, newId: string) {
    if (line.trim().startsWith('%%'))
        return line;
    let hasLink = false;
    const renamedLine = line.replace(LINK_LINE_PIECE_RE, (piece: string, link: string | undefined, id: string | undefined) => {
        if (link)
            hasLink = true;
        if (id === oldId)
            return newId;
        return piece;
    });
    if (!hasLink)
        return line;
    return renamedLine;
}

// Only the subgraph line, the arrow ends, the style lines and the class lines change: a plain id like "group" can also be a word in a title.
export function buildSubgraphRenamedSource(graph: EditorGraph, oldId: string, newId: string) {
    const lines = graph.lines.slice();
    const subgraph = findSubgraph(lines, oldId)!;
    // lines[subgraph.lineIndex] = lines[subgraph.lineIndex].replace(/(subgraph\s+)[A-Za-z0-9_]+/, (_, keyword) => keyword + newId);
    lines[subgraph.lineIndex] = lines[subgraph.lineIndex].replace(new RegExp(`(subgraph\\s+)${ID_PATTERN}`), (_, keyword) => keyword + newId);
    // // An arrow end is at the start of its line or after an arrow.
    // // const arrowEnd = new RegExp(`(^\\s*|-->\\s*)${oldId}(?![A-Za-z0-9_])`, 'g');
    // const arrowEnd = new RegExp(`(^\\s*|(?:-->|~~~)\\s*)${oldId}(?![A-Za-z0-9_])`, 'g');
    // const arrowLineIndexes = new Set<number>();
    // // The graph does not hold invisible links (~~~), so their lines are found here.
    // for (const [lineIndex, line] of lines.entries()) {
    //     if (INVISIBLE_LINK_LINE_RE.test(line))
    //         arrowLineIndexes.add(lineIndex);
    // }
    // for (const edge of graph.allEdges) {
    //     if (edge.from === oldId)
    //         arrowLineIndexes.add(edge.lineIndex);
    //     if (edge.to === oldId)
    //         arrowLineIndexes.add(edge.lineIndex);
    // }
    // for (const lineIndex of arrowLineIndexes)
    //     lines[lineIndex] = lines[lineIndex].replace(arrowEnd, (_, before) => before + newId);
    for (const [lineIndex, line] of lines.entries())
        lines[lineIndex] = buildLineWithRenamedLinkEnds(line, oldId, newId);
    // const styleTarget = new RegExp(`^(\\s*style\\s+)${oldId}(?![A-Za-z0-9_])`);
    const styleTarget = new RegExp(`^(\\s*style\\s+)${oldId}(?![A-Za-z0-9_-])`);
    for (const [lineIndex, line] of lines.entries())
        lines[lineIndex] = line.replace(styleTarget, (_, keyword) => keyword + newId);
    for (const [lineIndex, line] of lines.entries()) {
        const match = line.match(CLASS_LINE_RE);
        if (!match)
            continue;
        const ids = match[2].split(',').map((id) => id === oldId ? newId : id);
        lines[lineIndex] = `${match[1]}class ${ids.join(',')} ${match[3]}`;
    }
    return lines.join('\n');
}
