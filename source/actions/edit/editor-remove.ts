import { state } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
// import { appendInlineDecl, buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
// import { buildBlockRemovedSource, buildChoiceRemovedSource, buildChoicesRemovedSource } from '../../model/source-edit.ts';
// import { buildBlockRemovedSource, buildChoiceRemovedSource, buildChoicesRemovedSource, buildSourceWithNodesDisconnected, buildSourceWithNodesRemoved } from '../../model/source-edit.ts';
// import { buildBlockRemovedSource, buildChoicesRemovedSource, buildSourceWithNodesDisconnected, buildSourceWithNodesRemoved } from '../../model/source-edit.ts';
import { buildBlockRemovedSource, buildChoiceRemovedSource, buildChoicesRemovedSource, buildSourceWithNodesDisconnected, buildSourceWithNodesRemoved } from '../../model/source-edit.ts';
import { codeBox } from '../../app/dom.ts';
import { refuseEditInFilteredRouteView } from '../navigation/filtered-route-view.ts';
// import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
// import { applyEditorSource, selectEditorNode, setEditorActionPromise } from './editor-actions.ts';
// import { selectEditorNode, setEditorActionPromise } from './editor-actions.ts';
import { executeEditorAction, selectEditorNode, setEditorActionPromise } from './editor-actions.ts';
import { applyRemovalAndSelectNeighbor } from './editor-remove-select.ts';

// // "Remove choices" on the decision is the only way to remove a choice.
export function removeChoice() {
  if (!state.selectedEditorNodeId)
    return;
  const graph = getEditorGraph();
  const removedId = state.selectedEditorNodeId;
  const newSource = buildChoiceRemovedSource(graph, state.selectedEditorNodeId);
  // Clear selection before committing so the saved metadata doesn't point at the node this removes.
  selectEditorNode(null);
  // setEditorActionPromise(applyEditorSource(newSource));
  setEditorActionPromise(applyRemovalAndSelectNeighbor(newSource, removedId));
}

export function removeBlock() {
  if (!state.selectedEditorNodeId)
    return;
  const graph = getEditorGraph();
  const removedId = state.selectedEditorNodeId;
  const newSource = buildBlockRemovedSource(graph, state.selectedEditorNodeId);
  // Clear selection before committing so the saved metadata doesn't point at the node this removes.
  selectEditorNode(null);
  // setEditorActionPromise(applyEditorSource(newSource));
  setEditorActionPromise(applyRemovalAndSelectNeighbor(newSource, removedId));
}

// "Connect Parent to Child and Delete Node" for a list of blocks. A decision keeps the path of its first choice.
export function removeNodesAndConnectParentsToChild(ids: string[]) {
    // A choice in the list stops the whole delete.
    for (const id of ids) {
        if (getEditorGraph().nodes.get(id)?.kind === 'choice')
            return;
    }
    // One refused node stops the whole delete.
    for (const id of ids) {
        if (refuseEditInFilteredRouteView('removeNode', id))
            return;
    }
    const newSource = buildSourceWithNodesRemoved(codeBox.value, ids);
    // Clear selection before committing so the saved metadata doesn't point at a removed node.
    selectEditorNode(null);
    executeEditorAction(() => applyRemovalAndSelectNeighbor(newSource, ids[ids.length - 1]));
}

// "Disconnect Child and Delete Node" for a list of blocks.
export function removeNodesAndDisconnectChild(ids: string[]) {
    // A choice in the list stops the whole delete.
    for (const id of ids) {
        if (getEditorGraph().nodes.get(id)?.kind === 'choice')
            return;
    }
    // One refused node stops the whole delete.
    for (const id of ids) {
        if (refuseEditInFilteredRouteView('removeNode', id))
            return;
    }
    const newSource = buildSourceWithNodesDisconnected(getEditorGraph(), ids);
    // Clear selection before committing so the saved metadata doesn't point at a removed node.
    selectEditorNode(null);
    executeEditorAction(() => applyRemovalAndSelectNeighbor(newSource, ids[ids.length - 1]));
}

export function removeChoices() {
  if (!state.selectedEditorNodeId)
    return;
  const graph = getEditorGraph();
  const questionId = state.selectedEditorNodeId;
  // const removedLineIndexes = new Set<number>();
  // const newLines: string[] = [];
  // for (const edge of graph.edges) {
  //   if (edge.from !== questionId)
  //     continue;
  //   removedLineIndexes.add(edge.lineIndex);
  //   const targetNode = graph.nodes.get(edge.to);
  //   const isImmediateChoice = targetNode?.kind === 'choice';
  //   if (!isImmediateChoice) {
  //     appendInlineDecl(edge, edge.to, graph, newLines);
  //     continue;
  //   }
  //   const choiceNodeId = edge.to;
  //   removedLineIndexes.add(targetNode!.lineIndex);
  //   for (const inner of graph.edges) {
  //     if (inner === edge)
  //       continue;
  //     const touchesChoice = inner.from === choiceNodeId || inner.to === choiceNodeId;
  //     if (!touchesChoice)
  //       continue;
  //     removedLineIndexes.add(inner.lineIndex);
  //     const otherEndpoint = inner.from === choiceNodeId ? inner.to : inner.from;
  //     if (otherEndpoint !== choiceNodeId)
  //       appendInlineDecl(inner, otherEndpoint, graph, newLines);
  //   }
  // }
  // setEditorActionPromise(applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines)));
  // setEditorActionPromise(applyEditorSource(buildChoicesRemovedSource(graph, questionId)));
  setEditorActionPromise(applyRemovalAndSelectNeighbor(buildChoicesRemovedSource(graph, questionId), questionId));
}
