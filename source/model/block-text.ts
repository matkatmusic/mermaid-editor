import { decodeLabelLineBreaks, decodeLabelQuotes } from './editor-label-text.ts';

export function getNodeTextFieldText(label: string) {
    // return decodeLabelLineBreaks(decodeLabelQuotes(label));
    return decodeLabelQuotes(decodeLabelLineBreaks(label));
}

// The fence lines of a code block and the two backticks of a code span are not drawn.
export function computeExpectedDrawnText(label: string) {
    // The split keeps the code text, so the pieces are text, code, text, code, ...
    const fieldCodeBlockPattern = /^```\n([\s\S]*?)\n```$/m;
    const pieces = getNodeTextFieldText(label).split(fieldCodeBlockPattern);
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
