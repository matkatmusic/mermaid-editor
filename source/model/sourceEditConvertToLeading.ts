import { buildSourceWithArrowMoved } from '../actions/edit/editorConnect.ts';
import { parseEditorGraph } from './editorGraphParse.ts';
import type { EditorGraph } from './editorTypes.ts';

// Every arrow into the block moves its end to the one child of the block.
export function buildBlockConvertedToLeadingSource(graph: EditorGraph, nodeId: string) {
    const childId = graph.allEdges.find((edge) => edge.from === nodeId)!.to;
    const arrowsIntoBlock = graph.allEdges.filter((edge) => edge.to === nodeId);
    let currentGraph = graph;
    let source = graph.lines.join('\n');
    for (let movedCount = 0; movedCount < arrowsIntoBlock.length; movedCount++) {
        const arrow = currentGraph.allEdges.find((edge) => edge.to === nodeId)!;
        source = buildSourceWithArrowMoved(currentGraph, { arrow, newEndId: childId, tooltip: '' });
        // A move can split one line into more lines, so the line numbers must be read again.
        currentGraph = parseEditorGraph(source).graph;
    }
    return source;
}
