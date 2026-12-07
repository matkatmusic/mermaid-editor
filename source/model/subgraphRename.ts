import type { EditorGraph } from './editorTypes.ts';
import { getIdPattern } from './editorSubgraphLine.ts';
import { getClassLinePattern } from './classLines.ts';
import { findSubgraph } from './subgraph.ts';

// const INVISIBLE_LINK_LINE_RE = /^\s*[A-Za-z0-9_]+\s*~~~/;
// A leading "<", or a leading "x" or "o" after a space, is part of the link.
function getLinkHeadPattern(): string {
    return '(?:<|(?<=\\s)[xo](?=[-=.]))?';
}

function getLinkTextPattern(): string {
    return '(?:"[^"]*"|[^"])*?';
}

// Each match is one piece of a link line: quotes, labels and link texts never count as ids.
function createLinkLinePieceRegex(): RegExp {
    const linkHead = getLinkHeadPattern();
    const linkText = getLinkTextPattern();
    const pieces = [
        '"[^"]*"',
        '\\|(?:"[^"]*"|[^"|])*\\|',
        '[\\[({](?:"[^"]*"|[^"\\])}])*[\\])}]+',
        ':::\\s*[A-Za-z0-9_-]+',
        '[A-Za-z0-9_]+@(?!\\{)',
        // The links with a text come first, then the plain links.
        `(?<link>${linkHead}(?:--(?![-xo>])${linkText}--+[-xo>]|==(?![=xo>])${linkText}==+[=xo>]|-\\.(?![-.])${linkText}\\.+-[xo>]?|--+[-xo>]|==+[=xo>]|-?\\.+-[xo>]?|~~~+))`,
        // '(?<id>[A-Za-z0-9_]+)',
        `(?<id>${getIdPattern()})`,
    ];
    return new RegExp(pieces.join('|'), 'g');
}

function containsLink(line: string): boolean {
    const linkLinePieceRegex = createLinkLinePieceRegex();
    for (const match of line.matchAll(linkLinePieceRegex)) {
        const link = match.groups?.link;
        if (link)
            return true;
    }
    return false;
}

function createLinkPieceRenamer(oldId: string, newId: string) {
    function replaceLinkPieceId(piece: string, link: string | undefined, id: string | undefined): string {
        if (id === oldId)
            return newId;
        return piece;
    }
    return replaceLinkPieceId;
}

function createKeywordPrefixer(newId: string) {
    function replaceIdAfterKeyword(_match: string, keyword: string): string {
        return keyword + newId;
    }
    return replaceIdAfterKeyword;
}

function buildLineWithRenamedLinkEnds(line: string, oldId: string, newId: string) {
    const isComment = line.trim().startsWith('%%');
    if (isComment)
        return line;
    const hasLink = containsLink(line);
    if (!hasLink)
        return line;
    const linkLinePieceRegex = createLinkLinePieceRegex();
    const linkPieceRenamer = createLinkPieceRenamer(oldId, newId);
    return line.replace(linkLinePieceRegex, linkPieceRenamer);
}

function buildClassLineWithRenamedId(line: string, oldId: string, newId: string): string {
    const match = line.match(getClassLinePattern());
    if (!match)
        return line;
    const ids: string[] = [];
    for (const id of match[2].split(',')) {
        if (id === oldId)
            ids.push(newId);
        else
            ids.push(id);
    }
    return `${match[1]}class ${ids.join(',')} ${match[3]}`;
}

// Only subgraph, arrow, style and class lines change, because a plain id can be a title word.
export function buildSubgraphRenamedSource(graph: EditorGraph, oldId: string, newId: string) {
    const lines = graph.lines.slice();
    const subgraph = findSubgraph(lines, oldId)!;
    const keywordPrefixer = createKeywordPrefixer(newId);
    const subgraphKeywordRegex = new RegExp(`(subgraph\\s+)${getIdPattern()}`);
    // lines[subgraph.lineIndex] = lines[subgraph.lineIndex].replace(/(subgraph\s+)[A-Za-z0-9_]+/, (_, keyword) => keyword + newId);
    lines[subgraph.lineIndex] = lines[subgraph.lineIndex].replace(subgraphKeywordRegex, keywordPrefixer);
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
        lines[lineIndex] = line.replace(styleTarget, keywordPrefixer);
    for (const [lineIndex, line] of lines.entries())
        lines[lineIndex] = buildClassLineWithRenamedId(line, oldId, newId);
    return lines.join('\n');
}
