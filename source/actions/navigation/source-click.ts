import { codeBox, diagramBox, outputBox } from '../../app/dom.ts';
import { parseEditorGraph } from '../../model/editor-graph-parse.ts';
import { NotInDiagramReason } from '../../model/source-search.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { showNotInDiagramPopup } from '../../views/main-diagram/not-in-diagram-popup.ts';
import { isNodeDrawn } from './filtered-route-view.ts';

function scrollBlockIntoView(id: string) {
    if (!isNodeDrawn(id)) {
        showNotInDiagramPopup(NotInDiagramReason.HiddenByViewType);
        return;
    }
    moveNodeToViewportCenter(outputBox, diagramBox, id);
}

// A line number scrolls only when its line has exactly one block name.
function scrollClickedLineBlockIntoView(event: Event) {
    const lineStart = (event as CustomEvent<number>).detail;
    const source = codeBox.value;
    const { graph } = parseEditorGraph(source);
    const line = source.slice(lineStart).split('\n')[0];
    const names = (line.match(/\w+/g) ?? []).filter((word) => graph.nodes.has(word));
    if (names.length === 1)
        scrollBlockIntoView(names[0]);
}

function scrollClickedWordBlockIntoView(event: Event) {
    const word = (event as CustomEvent<string>).detail;
    if (parseEditorGraph(codeBox.value).graph.nodes.has(word))
        scrollBlockIntoView(word);
}

codeBox.addEventListener('linenumberclick', scrollClickedLineBlockIntoView);
codeBox.addEventListener('wordclick', scrollClickedWordBlockIntoView);
