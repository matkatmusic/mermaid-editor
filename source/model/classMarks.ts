import { isCommented } from './class-lines.ts';
import { getIdPattern } from './editorSubgraphLine.ts';

// Quotes, link texts and block texts match as whole pieces, so a ":::" inside them is no class mark.
function createClassMarkPieceRegExp() {
    return new RegExp([
        '"[^"]*"',
        '\\|[^|]*\\|',
        `(?<nodeId>${getIdPattern()})(?<blockText>[\\[({](?:"[^"]*"|[^"\\])}])*[\\])}]+)?:::(?<className>(?:(?!--|-\\.)[\\p{L}0-9_.-])+)(?=$|[\\s;&<=~]|--|-\\.)`,
        '[\\[({](?:"[^"]*"|[^"\\])}])*[\\])}]+',
    ].join('|'), 'gu');
}

// The ":::name" marks of one line. A comment line has none.
export function listClassMarks(line: string) {
    const lineIsCommented = isCommented(line);
    if (lineIsCommented)
        return [];
    const marks: { nodeId: string; className: string }[] = [];
    for (const match of line.matchAll(createClassMarkPieceRegExp())) {
        const { nodeId, className } = match.groups!;
        if (className)
            marks.push({ nodeId, className });
    }
    return marks;
}

export function buildLineWithoutClassMarks(line: string, isRemovedMarkOf: (nodeId: string) => boolean) {
    const lineIsCommented = isCommented(line);
    if (lineIsCommented)
        return line;
    function replaceClassMarkPiece(piece: string, nodeId: string, blockText: string | undefined, className: string | undefined) {
        if (!className)
            return piece;
        const markIsRemoved = isRemovedMarkOf(nodeId);
        if (!markIsRemoved)
            return piece;
        return nodeId + (blockText ?? '');
    }
    return line.replace(createClassMarkPieceRegExp(), replaceClassMarkPiece);
}
