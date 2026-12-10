import { multiClassPickerBtn, multiClassPickerList, multiNodeAlignRow, multiNodeIdList, multiNodeInspector, multiNodeLevelSelect, nodeAlignRow, nodeInspector, nodeLevelSelect } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';
import { CHOICE_REMOVAL_REFUSAL, type EditorGraph, type EditorNode } from '../../model/editorTypes.ts';
import { multiNodeButtons } from '../../app/dom.ts';
import { setClassPickerListPositionInsideWindow } from './nodeInspectorClass.ts';
import { findClassNamesOfNodes, findCommonNodeProperty, renderAlignButtons, renderClassPicker, renderDecisionShape, renderLevelSelect } from './multiNodeInspectorFields.ts';
import { getActionIcons } from './actionIcons.ts';
import { findArrowReplacedByLink, isAlreadyLinked } from '../../actions/edit/editorConnect.ts';
// import { findDetachMove, findMergeMove, type ArrowMove } from '../../actions/edit/editorDetachMerge.ts';
import { buildSourceWithNodesSwapped } from '../../model/sourceEditSwap.ts';

// The panel uses the level choices and the align buttons of the single-node inspector.
function initMultiNodeInspector() {
    if (multiNodeInspector.dataset.isSetUp)
        return;
    multiNodeInspector.dataset.isSetUp = 'true';
    multiNodeLevelSelect.innerHTML = nodeLevelSelect.innerHTML;
    for (const buttonRow of nodeAlignRow.querySelectorAll('.align-button-row'))
        multiNodeAlignRow.append(buttonRow.cloneNode(true));
    multiClassPickerBtn.addEventListener('click', toggleMultiClassPickerList);
    document.addEventListener('click', closeMultiClassPickerOnOutsideClick);
}

// An edit in the source drawer can remove a selected block.
function findSelectedNodes(graph: EditorGraph) {
    const nodes: EditorNode[] = [];
    const state = getState();
    for (const id of state.multiSelectedNodeIds) {
        const node = graph.nodes.get(id);
        if (node)
            nodes.push(node);
    }
    return nodes;
}

function renderPanelVisibility(isMultiSelection: boolean) {
    nodeInspector.classList.toggle('multi', isMultiSelection);
    multiNodeInspector.hidden = !isMultiSelection;
    const state = getState();
    multiNodeIdList.value = state.multiSelectedNodeIds.join('\n');
}

function renderMultiNodeFields(graph: EditorGraph) {
    const source = graph.lines.join('\n');
    const nodes = findSelectedNodes(graph);
    const classNames = findClassNamesOfNodes(source, nodes);
    const kind = findCommonNodeProperty(nodes, 'kind');
    renderLevelSelect(source, nodes, classNames);
    renderAlignButtons(graph.lines, nodes);
    renderDecisionShape(nodes, kind);
    renderClassPicker(source, classNames, kind);
}

// The panel lies over the single-node inspector, which keeps its place hidden: both have one height.
export function renderMultiNodeInspector(graph: EditorGraph) {
    initMultiNodeInspector();
    const state = getState();
    const isMultiSelection = state.multiSelectedNodeIds.length >= 2;
    renderPanelVisibility(isMultiSelection);
    if (!isMultiSelection)
        return;
    renderMultiNodeFields(graph);
    // Task 188: the graph actions are in the right-click menu (viewport-menu.ts), so the panel has no action buttons.
}


function toggleMultiClassPickerList() {
    multiClassPickerList.hidden = !multiClassPickerList.hidden;
    if (!multiClassPickerList.hidden)
        setClassPickerListPositionInsideWindow(multiClassPickerBtn, multiClassPickerList);
}

function closeMultiClassPickerOnOutsideClick(event: MouseEvent) {
    const insidePicker = (event.target as HTMLElement).closest('#multiClassPicker');
    if (!insidePicker)
        multiClassPickerList.hidden = true;
}

