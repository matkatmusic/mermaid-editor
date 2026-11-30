import { decodeLabelLineBreaks, decodeLabelQuotes } from './editor-parse.ts';

// The split keeps the code text, so the pieces are text, code, text, code, ...
const FIELD_CODE_BLOCK_PATTERN = /^```\n([\s\S]*?)\n```$/m;

export function getNodeTextFieldText(label: string) {
    // return decodeLabelLineBreaks(decodeLabelQuotes(label));
    return decodeLabelQuotes(decodeLabelLineBreaks(label));
}

// The fence lines of a code block and the two backticks of a code span are not drawn.
export function computeExpectedDrawnText(label: string) {
    const pieces = getNodeTextFieldText(label).split(FIELD_CODE_BLOCK_PATTERN);
    const drawnPieces: string[] = [];
    for (const [index, piece] of pieces.entries()) {
        const isCodeBlock = index % 2 === 1;
        if (isCodeBlock) {
            drawnPieces.push(piece);
            continue;
        }
        drawnPieces.push(piece.replace(/`([^`]+)`/g, '$1'));
    }
    return drawnPieces.join('');
}
