import type { StringStream } from '@codemirror/language';

export interface HighlightState {
    shapeCloser: string;
    isInComment: boolean;
    isInChoiceLabel: boolean;
    isBlockNameListNext: boolean;
    isRestOfLinePlain: boolean;
}

export function createHighlightState(): HighlightState {
    return { shapeCloser: '', isInComment: false, isInChoiceLabel: false, isBlockNameListNext: false, isRestOfLinePlain: false };
}

function getKeyWords(): Set<string> {
    return new Set(['flowchart', 'graph', 'TD', 'TB', 'BT', 'LR', 'RL', 'subgraph', 'end', 'direction', 'classDef', 'class', 'style', 'linkStyle']);
}

function getShapeCloserByOpener(): Record<string, string> {
    return { '[': ']', '(': ')', '{': '}' };
}

export function getQuotedTextPattern(): RegExp {
    return /^"[^"]*"/;
}

export function readCommentToken(stream: StringStream) {
    const isPropsMarker = stream.match('==props==');
    if (isPropsMarker)
        return 'keyword';
    const foundPropsMarker = stream.skipTo('==props==');
    if (!foundPropsMarker)
        stream.skipToEnd();
    return 'comment';
}

export function readBlockTextToken(stream: StringStream, state: HighlightState) {
    const textBeforeCloserOrQuotePattern = /^[^"\])}]+/;
    const hasCloser = stream.match(state.shapeCloser);
    if (hasCloser) {
        state.shapeCloser = '';
        return null;
    }
    const hasQuotedText = stream.match(getQuotedTextPattern());
    if (hasQuotedText)
        return 'string';
    const hasPlainText = stream.match(textBeforeCloserOrQuotePattern);
    if (!hasPlainText)
        stream.next();
    return 'string';
}

export function readShapeOpener(stream: StringStream, state: HighlightState) {
    const openers = stream.match(/^[\[({]+/) as RegExpMatchArray | null;
    if (!openers)
        return false;
    const shapeCloserByOpener = getShapeCloserByOpener();
    const reversedOpeners = [...openers[0]].reverse();
    let shapeCloser = '';
    for (const opener of reversedOpeners)
        shapeCloser += shapeCloserByOpener[opener];
    state.shapeCloser = shapeCloser;
    return true;
}

export function readWordToken(word: string, state: HighlightState) {
    const isKeyWord = getKeyWords().has(word);
    if (!isKeyWord)
        return 'variableName';
    if (word === 'class')
        state.isBlockNameListNext = true;
    if (word === 'classDef')
        state.isRestOfLinePlain = true;
    if (word === 'style')
        state.isBlockNameListNext = true;
    if (word === 'linkStyle')
        state.isRestOfLinePlain = true;
    return 'keyword';
}
