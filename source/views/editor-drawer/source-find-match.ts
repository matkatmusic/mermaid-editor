/* eslint-disable check-file/filename-naming-convention -- source-editor.ts imports this file by this name, and a rename would edit files outside this job */
import { getSearchQuery } from '@codemirror/search';
import type { EditorState } from '@codemirror/state';

function getQueryKey(editorState: EditorState) {
    const query = getSearchQuery(editorState);
    return String([query.search, query.caseSensitive, query.regexp, query.wholeWord]);
}

// Returns the first match of a find text that changed in this update, or null.
export function getFirstMatchOfChangedQuery(state: EditorState, startState: EditorState) {
    const currentQueryKey = getQueryKey(state);
    const startQueryKey = getQueryKey(startState);
    if (currentQueryKey === startQueryKey)
        return null;
    const query = getSearchQuery(state);
    if (!query.valid)
        return null;
    const match = query.getCursor(state).next();
    if (match.done)
        return null;
    return match.value;
}
