import { countCommonEndCharacters, countCommonStartCharacters } from './common-text.ts';

// Only the changed middle is replaced: a whole-text replace corrupts the text on the next undo.
export function getChangedMiddleReplacement(oldText: string, newText: string) {
    const commonStart = countCommonStartCharacters(oldText, newText);
    const commonEnd = countCommonEndCharacters(oldText.slice(commonStart), newText.slice(commonStart));
    return { from: commonStart, to: oldText.length - commonEnd, insert: newText.slice(commonStart, newText.length - commonEnd) };
}
