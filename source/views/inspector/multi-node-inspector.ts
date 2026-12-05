// import { multiNodeIdList, multiNodeInspector, nodeInspector } from '../../app/dom.ts';
// import { multiClassPickerBtn, multiClassPickerLabel, multiClassPickerList, multiClassPickerSwatch, multiDecisionShapeRow, multiDecisionShapeSwitch, multiLinkBtn, multiNodeAlignRow,multiNodeClassRow, multiNodeIdList, multiNodeInspector, multiNodeLevelSelect, multiSwapBtn, nodeAlignRow, nodeInspector, nodeLevelSelect } from '../../app/dom.ts';
import { multiClassPickerBtn, multiClassPickerLabel, multiClassPickerList, multiClassPickerSwatch, multiDecisionShapeRow, multiDecisionShapeSwitch, multiNodeAlignRow,multiNodeClassRow, multiNodeIdList, multiNodeInspector, multiNodeLevelSelect, nodeAlignRow, nodeInspector, nodeLevelSelect } from '../../app/dom.ts';
import { state } from '../../app/state.ts';
import { findClassDef, findClassOfNode } from '../../model/class-lookup.ts';
// import type { EditorGraph } from '../../model/editor-types.ts';
import { CHOICE_REMOVAL_REFUSAL, type EditorGraph, type EditorNode } from '../../model/editor-types.ts';
import { multiNodeButtons } from '../../app/dom.ts';
import { getNodeAlign } from '../../model/node-align.ts';
import { buildClassPickerRows, setClassPickerListPositionInsideWindow } from './node-inspector-class.ts';
import { ACTION_ICONS } from './action-icons.ts';
// import { findArrowReplacedByLink } from '../../actions/edit/editor-connect.ts';
import { findArrowReplacedByLink, isAlreadyLinked } from '../../actions/edit/editor-connect.ts';
// import { findDetachMove, type ArrowMove } from '../../actions/edit/editor-connect.ts';
// import { multiDetachBtn } from '../../app/dom.ts';
import { findDetachMove, findMergeMove, type ArrowMove } from '../../actions/edit/editor-connect.ts';
// import { multiDetachBtn, multiMergeBtn } from '../../app/dom.ts';
import { buildSourceWithNodesSwapped } from '../../model/source-edit-swap.ts';

// The panel uses the level choices and the align buttons of the single-node inspector.
// multiNodeLevelSelect.innerHTML = nodeLevelSelect.innerHTML;
// for (const buttonRow of nodeAlignRow.querySelectorAll('.align-button-row'))
//     multiNodeAlignRow.append(buttonRow.cloneNode(true));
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

// The value that every block has, or undefined for blocks that do not agree.
function findCommonValue<Value>(values: Value[]) {
    // const isCommon = values.every((value) => value === values[0]);
    // return isCommon ? values[0] : undefined;
    for (const value of values) {
        if (value !== values[0])
            return undefined;
    }
    return values[0];
}

function findCommonNodeProperty<Key extends keyof EditorNode>(nodes: EditorNode[], key: Key) {
    const values: EditorNode[Key][] = [];
    for (const node of nodes)
        values.push(node[key]);
    return findCommonValue(values);
}

// An edit in the source drawer can remove a selected block.
function findSelectedNodes(graph: EditorGraph) {
    const nodes: EditorNode[] = [];
    for (const id of state.multiSelectedNodeIds) {
        const node = graph.nodes.get(id);
        if (node)
            nodes.push(node);
    }
    return nodes;
}

function findClassNamesOfNodes(source: string, nodes: EditorNode[]) {
    const classNames: string[] = [];
    for (const node of nodes)
        classNames.push(findClassOfNode(source, node.id) ?? '(none)');
    return classNames;
}

function findAnyClassWithLevelsOff(source: string, classNames: string[]) {
    for (const className of classNames) {
        const classDef = findClassDef(source, className);
        if (classDef?.isLevelsOff)
            return true;
    }
    return false;
}

function renderLevelSelect(source: string, nodes: EditorNode[], classNames: string[]) {
    const levels: string[] = [];
    for (const node of nodes)
        levels.push(String(node.level ?? ''));
    const level = findCommonValue(levels);
    multiNodeLevelSelect.value = level ?? '';
    if (level === undefined)
        multiNodeLevelSelect.selectedIndex = -1;
    multiNodeLevelSelect.disabled = findAnyClassWithLevelsOff(source, classNames);
}

function findCommonAlign(lines: string[], nodes: EditorNode[]) {
    const justifications: string[] = [];
    const alignments: string[] = [];
    for (const node of nodes) {
        const align = getNodeAlign(lines, node.id);
        justifications.push(align.justification);
        alignments.push(align.alignment);
    }
    return { justification: findCommonValue(justifications), alignment: findCommonValue(alignments) };
}

function renderAlignButtons(lines: string[], nodes: EditorNode[]) {
    const { justification, alignment } = findCommonAlign(lines, nodes);
    for (const button of multiNodeAlignRow.querySelectorAll('button')) {
        const isJustificationPressed = !!justification && button.dataset.justification === justification;
        const isAlignmentPressed = !!alignment && button.dataset.alignment === alignment;
        button.setAttribute('aria-pressed', String(isJustificationPressed || isAlignmentPressed));
    }
}

function renderDecisionShape(nodes: EditorNode[], kind: EditorNode['kind'] | undefined) {
    multiDecisionShapeRow.hidden = kind !== 'question';
    const isHexagon = findCommonNodeProperty(nodes, 'isHexagon');
    multiDecisionShapeSwitch.indeterminate = isHexagon === undefined;
    multiDecisionShapeSwitch.checked = isHexagon === false;
}

function renderClassPicker(source: string, classNames: string[], kind: EditorNode['kind'] | undefined) {
    multiNodeClassRow.hidden = kind === undefined;
    const className = findCommonValue(classNames);
    const classDef = findClassDef(source, className ?? '');
    multiClassPickerLabel.textContent = className ?? '';
    multiClassPickerSwatch.style.background = classDef ? classDef.fill : 'transparent';
    multiClassPickerSwatch.style.borderColor = classDef ? classDef.stroke : '#999';
    multiClassPickerList.innerHTML = buildClassPickerRows(source).join('');
    multiClassPickerList.hidden = true;
}

function renderPanelVisibility(isMultiSelection: boolean) {
    nodeInspector.classList.toggle('multi', isMultiSelection);
    multiNodeInspector.hidden = !isMultiSelection;
    multiNodeIdList.value = state.multiSelectedNodeIds.join('\n');
}

// The panel lies over the single-node inspector, which keeps its place hidden: both have one height.
// export function renderMultiNodeInspector(isMultiSelection: boolean) {
export function renderMultiNodeInspector(graph: EditorGraph) {
    initMultiNodeInspector();
    const isMultiSelection = state.multiSelectedNodeIds.length >= 2;
    renderPanelVisibility(isMultiSelection);
    if (!isMultiSelection)
        return;
    const source = graph.lines.join('\n');
    const nodes = findSelectedNodes(graph);
    const classNames = findClassNamesOfNodes(source, nodes);
    const kind = findCommonNodeProperty(nodes, 'kind');
    renderLevelSelect(source, nodes, classNames);
    renderAlignButtons(graph.lines, nodes);
    renderDecisionShape(nodes, kind);
    renderClassPicker(source, classNames, kind);
    // Task 188: the graph actions are in the right-click menu (viewport-menu.ts), so the panel has no action buttons.
    // const hasChoice = nodes.some((node) => node.kind === 'choice');
    // for (const button of multiNodeButtons.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
    //     button.disabled = hasChoice;
    //     button.title = hasChoice ? CHOICE_REMOVAL_REFUSAL : button.getAttribute('aria-label')!;
    // }
    // const isPair = nodes.length === 2;
    // // multiSwapBtn.hidden = !(isPair && kind === 'block');
    // multiSwapBtn.hidden = true;
    // if (isPair) {
    //     // A swap of two blocks with no arrows changes nothing.
    //     if (kind === 'block')
    //         multiSwapBtn.hidden = buildSourceWithNodesSwapped(graph, nodes[0].id, nodes[1].id) === source;
    // }
    // multiLinkBtn.hidden = !isPair;
    // if (isPair)
    //     renderLinkButton(graph, nodes[0].id, nodes[1].id);
    // const ids = nodes.map((node) => node.id);
    // renderArrowMoveButton(multiDetachBtn, findDetachMove(graph, ids));
    // renderArrowMoveButton(multiMergeBtn, findMergeMove(graph, ids));
}

// function renderArrowMoveButton(button: HTMLButtonElement, move: ArrowMove | string) {
//     // A button that cannot work for the selection is hidden, not off.
//     button.hidden = typeof move === 'string';
//     // button.disabled = typeof move === 'string';
//     // button.title = typeof move === 'string' ? move : move.tooltip;
//     if (typeof move !== 'string')
//         button.title = move.tooltip;
// }
//
// function renderLinkButton(graph: EditorGraph, fromId: string, toId: string) {
//     const replacedArrow = findArrowReplacedByLink(graph, fromId, toId);
//     const iconName = replacedArrow ? 'link-nodes-replace' : 'link-nodes';
//     multiLinkBtn.querySelector('svg')!.innerHTML = ACTION_ICONS[iconName];
//     multiLinkBtn.title = replacedArrow
//         ? `Link: replaces the arrow ${replacedArrow.from} --> ${replacedArrow.to}`
//         : 'Link: add an arrow from the first selected node to the second';
//     const isLinked = isAlreadyLinked(graph, fromId, toId);
//     multiLinkBtn.hidden = isLinked;
//     // multiLinkBtn.disabled = isLinked;
//     // if (isLinked)
//     //     multiLinkBtn.title = `${fromId} is already linked to ${toId}`;
// }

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

// multiClassPickerBtn.addEventListener('click', toggleMultiClassPickerList);
// document.addEventListener('click', closeMultiClassPickerOnOutsideClick);
