import { walkBackBtn, walkBackChoices, walkBackDialog } from '../../app/dom.ts';
import { selectEditorNode } from './editorActions.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { getState } from '../../app/state.ts';
import { openWalkBackDialog } from '../../views/inspector/walkBackDialog.ts';
import { isNodeDrawn } from '../navigation/filteredRouteViewState.ts';

function collectParentIdsOfSelectedNode(graph: ReturnType<typeof getEditorGraph>) {
    const allParentIds: string[] = [];
    const state = getState();
    for (const edge of graph.edges) {
        const pointsAtSelectedNode = edge.to === state.selectedEditorNodeId;
        if (!pointsAtSelectedNode)
            continue;
        const isAlreadyListed = allParentIds.includes(edge.from);
        if (isAlreadyListed)
            continue;
        allParentIds.push(edge.from);
    }
    return allParentIds;
}
function filterDrawnNodeIds(nodeIds: string[]) {
    const drawnNodeIds: string[] = [];
    for (const nodeId of nodeIds) {
        const isDrawn = isNodeDrawn(nodeId);
        if (!isDrawn)
            continue;
        drawnNodeIds.push(nodeId);
    }
    return drawnNodeIds;
}
function selectParentOfSelectedNode() {
    const graph = getEditorGraph();
    const allParentIds = collectParentIdsOfSelectedNode(graph);
    // A view leaves some blocks out; Walk back skips them.
    const parentIds = filterDrawnNodeIds(allParentIds);
    if (!parentIds.length)
        return;
    const hasOneParent = parentIds.length === 1;
    if (hasOneParent) {
        selectEditorNode(parentIds[0]);
        return;
    }
    openWalkBackDialog(graph, parentIds);
}
function selectWalkBackChoice(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-node-id]');
    if (!button)
        return;
    walkBackDialog.close();
    selectEditorNode(button.dataset.nodeId!);
}
export function registerWalkBackEvents() {
    walkBackBtn.addEventListener('click', selectParentOfSelectedNode);
    walkBackChoices.addEventListener('click', selectWalkBackChoice);
}
