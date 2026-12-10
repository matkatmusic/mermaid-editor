import { codeBox, drawer, drawerToggle } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';
import type { SearchMatch } from '../../model/sourceSearch.ts';
import { findNodeLineIndex } from '../../model/editorParse.ts';
import { findSubgraph } from '../../model/subgraph.ts';




export function renderSourceLines() {
    const state = getState();
    const id = state.selectedEditorNodeId;
    let lineIndex = id ? findNodeLineIndex(codeBox.value.split('\n'), id) : -1;
    if (state.selectedSubgraphId)
        lineIndex = findSubgraph(codeBox.value.split('\n'), state.selectedSubgraphId)?.lineIndex ?? -1;
    codeBox.markSelectedLine(lineIndex);
}

export function selectMatchInSourceEditor(match: SearchMatch) {
    const isDrawerClosed = drawer.classList.contains('closed');
    if (isDrawerClosed)
        drawerToggle.click();
    // setSelectionRange on an unfocused textarea keeps the cursor in the Search box.
    codeBox.setSelectionRange(match.start, match.end);
    const lineIndex = codeBox.value.slice(0, match.start).split('\n').length - 1;
    codeBox.setScrollToLine(lineIndex);
}

function setCodeBoxScrollToLine(lineNum: number) {
    codeBox.setScrollToLine(lineNum);
}

function isDefinitionLineOfId(lines: string[], lineIndex: number, id: string): boolean {
    const trimmed = lines[lineIndex].trim();
    const startsWithId = trimmed.startsWith(id);
    const isNodeDefinition = startsWithId && ['[', '{', '('].includes(trimmed.charAt(id.length));
    const isSubgraphDefinition = findSubgraph(lines, id)?.lineIndex === lineIndex;
    const isDefinitionLine = isNodeDefinition || isSubgraphDefinition;
    return isDefinitionLine;
}

function selectLineInCodeBox(lineIndex: number, start: number, lineLength: number) {
    const isDrawerOpen = !drawer.classList.contains('closed');
    if (isDrawerOpen)
        setCodeBoxScrollToLine(lineIndex);
    codeBox.focus();
    codeBox.setSelectionRange(start, start + lineLength);
    codeBox.blur();
}

export function selectNodeSourceLine(id: string) {
    const lines = codeBox.value.split('\n');
    let start = 0;
    for (let i = 0; i < lines.length; i++) {
        const isDefinitionLine = isDefinitionLineOfId(lines, i, id);
        if (isDefinitionLine) {
            selectLineInCodeBox(i, start, lines[i].length);
            return;
        }
        start += lines[i].length + 1;
    }
}


