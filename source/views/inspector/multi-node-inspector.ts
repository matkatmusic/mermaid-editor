import { multiNodeIdList, multiNodeInspector, nodeInspector } from '../../app/dom.ts';
import { state } from '../../app/state.ts';

// The panel lies over the single-node inspector, which keeps its place hidden: both have one height.
export function renderMultiNodeInspector(isMultiSelection: boolean) {
    nodeInspector.classList.toggle('multi', isMultiSelection);
    multiNodeInspector.hidden = !isMultiSelection;
    multiNodeIdList.value = state.multiSelectedNodeIds.join('\n');
}
