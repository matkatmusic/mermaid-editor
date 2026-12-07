import { multiClassPickerLabel, multiClassPickerList, multiClassPickerSwatch, multiDecisionShapeRow, multiDecisionShapeSwitch, multiNodeAlignRow, multiNodeClassRow, multiNodeLevelSelect } from '../../app/dom.ts';
import { findClassDef, findClassOfNode } from '../../model/classLookup.ts';
import type { EditorNode } from '../../model/editor-types.ts';
import { getNodeAlign } from '../../model/node-align.ts';
import { buildClassPickerRows } from './nodeInspectorClass.ts';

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

export function findCommonNodeProperty<Key extends keyof EditorNode>(nodes: EditorNode[], key: Key) {
    const values: EditorNode[Key][] = [];
    for (const node of nodes)
        values.push(node[key]);
    return findCommonValue(values);
}

export function findClassNamesOfNodes(source: string, nodes: EditorNode[]) {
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

export function renderLevelSelect(source: string, nodes: EditorNode[], classNames: string[]) {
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

export function renderAlignButtons(lines: string[], nodes: EditorNode[]) {
    const { justification, alignment } = findCommonAlign(lines, nodes);
    for (const button of multiNodeAlignRow.querySelectorAll('button')) {
        const isJustificationPressed = !!justification && button.dataset.justification === justification;
        const isAlignmentPressed = !!alignment && button.dataset.alignment === alignment;
        button.setAttribute('aria-pressed', String(isJustificationPressed || isAlignmentPressed));
    }
}

export function renderDecisionShape(nodes: EditorNode[], kind: EditorNode['kind'] | undefined) {
    multiDecisionShapeRow.hidden = kind !== 'question';
    const isHexagon = findCommonNodeProperty(nodes, 'isHexagon');
    multiDecisionShapeSwitch.indeterminate = isHexagon === undefined;
    multiDecisionShapeSwitch.checked = isHexagon === false;
}

export function renderClassPicker(source: string, classNames: string[], kind: EditorNode['kind'] | undefined) {
    multiNodeClassRow.hidden = kind === undefined;
    const className = findCommonValue(classNames);
    const classDef = findClassDef(source, className ?? '');
    multiClassPickerLabel.textContent = className ?? '';
    multiClassPickerSwatch.style.background = classDef ? classDef.fill : 'transparent';
    multiClassPickerSwatch.style.borderColor = classDef ? classDef.stroke : '#999';
    multiClassPickerList.innerHTML = buildClassPickerRows(source).join('');
    multiClassPickerList.hidden = true;
}
