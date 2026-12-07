import { codeBox, diagramBox, outputBox } from '../../app/dom.ts';
import { parseEditorGraph } from '../../model/editorGraphParse.ts';
import { NotInDiagramReason } from '../../model/not-in-diagram-reason.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { openNotInDiagramPopup } from '../../views/main-diagram/notInDiagramPopup.ts';
import { isNodeDrawn } from './filteredRouteViewState.ts';

function moveBlockIntoView(id: string) {
    const isBlockDrawn = isNodeDrawn(id);
    if (!isBlockDrawn) {
        openNotInDiagramPopup(NotInDiagramReason.HiddenByViewType);
        return;
    }
    moveNodeToViewportCenter(outputBox, diagramBox, id);
}

function listBlockNamesOnLine(lineStart: number) {
    const source = codeBox.value;
    const { graph } = parseEditorGraph(source);
    const line = source.slice(lineStart).split('\n')[0];
    const wordPattern = /\w+/g;
    const names: string[] = [];
    for (const wordMatch of line.matchAll(wordPattern)) {
        const isBlockName = graph.nodes.has(wordMatch[0]);
        if (isBlockName)
            names.push(wordMatch[0]);
    }
    return names;
}

// A line number scrolls only when its line has exactly one block name.
function moveClickedLineBlockIntoView(event: Event) {
    const lineStart = (event as CustomEvent<number>).detail;
    const names = listBlockNamesOnLine(lineStart);
    if (names.length === 1)
        moveBlockIntoView(names[0]);
}

// The title marks a line number whose click scrolls.
// Each hover sets it new, because the editor reuses these elements.
function setHoveredLineNumberTooltip(event: Event) {
    const { lineStart, numberElement } = (event as CustomEvent<{ lineStart: number; numberElement: HTMLElement }>).detail;
    const names = listBlockNamesOnLine(lineStart);
    numberElement.removeAttribute('title');
    if (names.length === 1)
        numberElement.title = 'center the main view on this node';
}

function moveClickedWordBlockIntoView(event: Event) {
    const word = (event as CustomEvent<string>).detail;
    const { graph } = parseEditorGraph(codeBox.value);
    const isBlockName = graph.nodes.has(word);
    if (isBlockName)
        moveBlockIntoView(word);
}

export function registerSourceClickListeners() {
    codeBox.addEventListener('linenumberclick', moveClickedLineBlockIntoView);
    codeBox.addEventListener('wordclick', moveClickedWordBlockIntoView);
    codeBox.addEventListener('linenumberhover', setHoveredLineNumberTooltip);
}
