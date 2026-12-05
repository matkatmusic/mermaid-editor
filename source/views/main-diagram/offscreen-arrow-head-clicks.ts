import { codeBox, diagramBox, outputBox } from '../../app/dom.ts';
// import { parseEdges } from '../../model/diagram-source.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
import { listSubgraphIds } from '../../model/editor-subgraph-line.ts';
import type { Edge } from '../../model/editor-types.ts';
import { getEdgeEnds } from './render-helpers.ts';

// The ends of every arrow, also of an arrow to or from a subgraph.
function listAllArrowEnds(): Edge[] {
    const arrowEnds: Edge[] = [];
    for (const edge of getEditorGraph().allEdges)
        arrowEnds.push([edge.from, edge.to]);
    return arrowEnds;
}

// A block element has "flowchart-<id>-" in its id. The id of a subgraph box ends with "-<id>".
function findDrawnElement(id: string) {
    const isSubgraph = listSubgraphIds(codeBox.value.split('\n')).has(id);
    if (isSubgraph)
        return diagramBox.querySelector(`g.cluster[id$="-${id}"]`)!;
    return diagramBox.querySelector(`[id*="flowchart-${id}-"]`)!;
}

// The capture phase stops the click before editor-events.ts selects or links a block.
function executeScrollToStartBlockOfCmdClickedArrow(event: MouseEvent) {
    // if (!event.metaKey)
    const isCommandKeyDown = isCommandKeyHeld(event);
    if (!isCommandKeyDown)
        return;
    let path = (event.target as Element).closest('path.flowchart-link');
    if (!path) {
        const head = (event.target as Element).closest('.offscreen-arrow-head');
        if (!head)
            return;
        path = diagramBox.querySelector(`path.flowchart-link[data-id="${head.getAttribute('data-edge-id')}"]`)!;
    }
    event.stopPropagation();
    // const [startBlockId] = getEdgeEnds(path, parseEdges(codeBox.value));
    // diagramBox.querySelector(`[id*="flowchart-${startBlockId}-"]`)!.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    const [startId] = getEdgeEnds(path, listAllArrowEnds());
    findDrawnElement(startId!).scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
}

function executeScrollToEndBlockOfClickedArrowHead(event: MouseEvent) {
    // if (event.metaKey)
    const isCommandKeyDown = isCommandKeyHeld(event);
    if (isCommandKeyDown)
        return;
    const head = (event.target as Element).closest('.offscreen-arrow-head');
    if (!head)
        return;
    event.stopPropagation();
    const path = diagramBox.querySelector(`path.flowchart-link[data-id="${head.getAttribute('data-edge-id')}"]`)!;
    // const [, endBlockId] = getEdgeEnds(path, parseEdges(codeBox.value));
    // diagramBox.querySelector(`[id*="flowchart-${endBlockId}-"]`)!.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    const [, endId] = getEdgeEnds(path, listAllArrowEnds());
    findDrawnElement(endId!).scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
}
export function installOffscreenArrowHeadClickListeners() {
    outputBox.addEventListener('click', executeScrollToStartBlockOfCmdClickedArrow, true);
    outputBox.addEventListener('click', executeScrollToEndBlockOfClickedArrowHead, true);
}
