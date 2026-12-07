/* eslint-disable check-file/filename-naming-convention -- source-editor.ts and source-highlight.test.ts import this file by this name, and a rename would edit files outside this job */
import { HighlightStyle, StreamLanguage, syntaxHighlighting, type StringStream } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { createHighlightState, getQuotedTextPattern, readBlockTextToken, readCommentToken, readShapeOpener, readWordToken } from './sourceHighlightReaders.ts';
import type { HighlightState } from './sourceHighlightReaders.ts';

function resetStateAtLineStart(stream: StringStream, state: HighlightState): void {
    const isLineStart = stream.sol();
    if (isLineStart) {
        Object.assign(state, createHighlightState());
        state.isInComment = stream.string.trimStart().startsWith('%%');
    }
}

function readRestOfLinePlainToken(stream: StringStream) {
    stream.skipToEnd();
    return null;
}

function readBlockNameListToken(stream: StringStream, state: HighlightState) {
    const blockNameListPattern = /^\w+(\s*,\s*\w+)*/;
    state.isBlockNameListNext = false;
    state.isRestOfLinePlain = true;
    stream.match(blockNameListPattern);
    return 'variableName';
}

function readChoiceLabelToken(stream: StringStream) {
    const hasLabelText = stream.match(/^[^|"]+/);
    if (!hasLabelText)
        stream.next();
    return 'string';
}

function readClassNameToken(stream: StringStream) {
    const hasClassName = stream.match(/^[\w-]+/);
    if (!hasClassName)
        stream.next();
    return null;
}

function readShapeOrWordToken(stream: StringStream, state: HighlightState) {
    const hasShapeOpener = readShapeOpener(stream, state);
    if (hasShapeOpener)
        return null;
    const word = stream.match(/^\w+/) as RegExpMatchArray | null;
    if (word)
        return readWordToken(word[0], state);
    stream.next();
    return null;
}

function readArrowOrWordToken(stream: StringStream, state: HighlightState) {
    const arrowMarkPattern = /^(<-->|-\.->|-\.-|-->|---|==>|--o|--x|~~~)/;
    const hasArrow = stream.match(arrowMarkPattern);
    if (hasArrow)
        return 'keyword';
    const hasClassMarker = stream.match(':::');
    if (hasClassMarker)
        return 'keyword';
    const textBeforeCursor = stream.string.slice(0, stream.pos);
    const isClassNameNext = textBeforeCursor.endsWith(':::');
    if (isClassNameNext)
        return readClassNameToken(stream);
    return readShapeOrWordToken(stream, state);
}

function readOperatorOrWordToken(stream: StringStream, state: HighlightState) {
    const hasQuotedText = stream.match(getQuotedTextPattern());
    if (hasQuotedText)
        return 'string';
    const hasChoiceBar = stream.eat('|');
    if (hasChoiceBar) {
        state.isInChoiceLabel = !state.isInChoiceLabel;
        return 'keyword';
    }
    if (state.isInChoiceLabel)
        return readChoiceLabelToken(stream);
    return readArrowOrWordToken(stream, state);
}

function readSourceToken(stream: StringStream, state: HighlightState) {
    resetStateAtLineStart(stream, state);
    if (state.shapeCloser)
        return readBlockTextToken(stream, state);
    const hasSpace = stream.eatSpace();
    if (hasSpace)
        return null;
    if (state.isInComment)
        return readCommentToken(stream);
    if (state.isRestOfLinePlain)
        return readRestOfLinePlainToken(stream);
    if (state.isBlockNameListNext)
        return readBlockNameListToken(stream, state);
    return readOperatorOrWordToken(stream, state);
}

function createSourceHighlightStyle(): HighlightStyle {
    return HighlightStyle.define([
        { tag: tags.comment, color: 'var(--tok-comment)' },
        { tag: tags.keyword, color: 'var(--tok-keyword)' },
        { tag: tags.variableName, color: 'var(--tok-block-name)' },
        { tag: tags.string, color: 'var(--tok-block-text)' },
    ]);
}

function createSourceLanguage(): StreamLanguage<HighlightState> {
    return StreamLanguage.define({ name: 'mermaidSource', startState: createHighlightState, token: readSourceToken });
}

// eslint-disable-next-line no-restricted-syntax -- source-editor.ts and source-highlight.test.ts import this value by name, and a change would edit files outside this job
export const sourceHighlighting = [createSourceLanguage(), syntaxHighlighting(createSourceHighlightStyle())];
