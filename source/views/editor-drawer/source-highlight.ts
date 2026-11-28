import { HighlightStyle, StreamLanguage, syntaxHighlighting, type StringStream } from '@codemirror/language';
import { tags } from '@lezer/highlight';

const KEY_WORDS = new Set(['flowchart', 'graph', 'TD', 'TB', 'BT', 'LR', 'RL', 'subgraph', 'end', 'direction', 'classDef', 'class', 'style', 'linkStyle']);
const SHAPE_CLOSER_BY_OPENER: Record<string, string> = { '[': ']', '(': ')', '{': '}' };
const ARROW_MARK = /^(<-->|-\.->|-\.-|-->|---|==>|--o|--x|~~~)/;
const QUOTED_TEXT = /^"[^"]*"/;
const TEXT_BEFORE_CLOSER_OR_QUOTE = /^[^"\])}]+/;
const BLOCK_NAME_LIST = /^\w+(\s*,\s*\w+)*/;

interface HighlightState {
    shapeCloser: string;
    isInComment: boolean;
    isInChoiceLabel: boolean;
    isBlockNameListNext: boolean;
    isRestOfLinePlain: boolean;
}

function createHighlightState(): HighlightState {
    return { shapeCloser: '', isInComment: false, isInChoiceLabel: false, isBlockNameListNext: false, isRestOfLinePlain: false };
}

function readCommentToken(stream: StringStream) {
    if (stream.match('==props=='))
        return 'keyword';
    if (!stream.skipTo('==props=='))
        stream.skipToEnd();
    return 'comment';
}

function readBlockTextToken(stream: StringStream, state: HighlightState) {
    if (stream.match(state.shapeCloser)) {
        state.shapeCloser = '';
        return null;
    }
    if (stream.match(QUOTED_TEXT))
        return 'string';
    if (!stream.match(TEXT_BEFORE_CLOSER_OR_QUOTE))
        stream.next();
    return 'string';
}

function readShapeOpener(stream: StringStream, state: HighlightState) {
    const openers = stream.match(/^[\[({]+/) as RegExpMatchArray | null;
    if (!openers)
        return false;
    state.shapeCloser = [...openers[0]].reverse().map((opener) => SHAPE_CLOSER_BY_OPENER[opener]).join('');
    return true;
}

function readWordToken(word: string, state: HighlightState) {
    if (!KEY_WORDS.has(word))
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

function readSourceToken(stream: StringStream, state: HighlightState) {
    if (stream.sol()) {
        Object.assign(state, createHighlightState());
        state.isInComment = stream.string.trimStart().startsWith('%%');
    }
    if (state.shapeCloser)
        return readBlockTextToken(stream, state);
    if (stream.eatSpace())
        return null;
    if (state.isInComment)
        return readCommentToken(stream);
    if (state.isRestOfLinePlain) {
        stream.skipToEnd();
        return null;
    }
    if (state.isBlockNameListNext) {
        state.isBlockNameListNext = false;
        state.isRestOfLinePlain = true;
        stream.match(BLOCK_NAME_LIST);
        return 'variableName';
    }
    if (stream.match(QUOTED_TEXT))
        return 'string';
    if (stream.eat('|')) {
        state.isInChoiceLabel = !state.isInChoiceLabel;
        return 'keyword';
    }
    if (state.isInChoiceLabel) {
        if (!stream.match(/^[^|"]+/))
            stream.next();
        return 'string';
    }
    if (stream.match(ARROW_MARK))
        return 'keyword';
    if (stream.match(':::'))
        return 'keyword';
    if (stream.string.slice(0, stream.pos).endsWith(':::')) {
        if (!stream.match(/^[\w-]+/))
            stream.next();
        return null;
    }
    if (readShapeOpener(stream, state))
        return null;
    const word = stream.match(/^\w+/) as RegExpMatchArray | null;
    if (word)
        return readWordToken(word[0], state);
    stream.next();
    return null;
}

export const sourceHighlightStyle = HighlightStyle.define([
    { tag: tags.comment, color: 'var(--tok-comment)' },
    { tag: tags.keyword, color: 'var(--tok-keyword)' },
    { tag: tags.variableName, color: 'var(--tok-block-name)' },
    { tag: tags.string, color: 'var(--tok-block-text)' },
]);

export const sourceLanguage = StreamLanguage.define({ name: 'mermaidSource', startState: createHighlightState, token: readSourceToken });

export const sourceHighlighting = [sourceLanguage, syntaxHighlighting(sourceHighlightStyle)];
