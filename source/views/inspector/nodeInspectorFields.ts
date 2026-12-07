import { INSPECTOR_TITLES } from '../../model/editor-types.ts';
import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { getNodeNamePart, getParentQuestionId } from '../../model/node-name.ts';
import { decisionShapeRow, decisionShapeSwitch, nodeKindChoiceBox, nodeKindQuestionBox, nodeKindStaticBox, nodeNameInput, nodeParentLabel, nodeAlignRow, nodeClassRow, nodeNotesInput, nodeNotesRow, nodeTextInput, nodeLevelRow, nodeLevelSelect, nodeKindRow, nodeInspectorTitle } from '../../app/dom.ts';
import { decodeLabelLineBreaks } from '../../model/editorLabelText.ts';
import { getNodeTextFieldText } from '../../model/blockText.ts';
import { renderClassPicker } from './nodeInspectorClass.ts';
import { getNodeAlign } from '../../model/node-align.ts';
import { findClassDef, findClassOfNode } from '../../model/classLookup.ts';
import { renderNameCheck } from './nodeInspectorNameCheck.ts';

export function renderNodeKindFields(node: EditorNode) {
    nodeKindRow.hidden = false;
    nodeInspectorTitle.textContent = INSPECTOR_TITLES[node.kind];
    // nodeTextInput.value = decodeLabelLineBreaks(decodeLabelQuotes(node.label));
    nodeTextInput.value = getNodeTextFieldText(node.label);
    nodeKindStaticBox.checked = node.kind === 'block';
    nodeKindQuestionBox.checked = node.kind === 'question';
    nodeKindChoiceBox.checked = node.kind === 'choice';
    decisionShapeRow.hidden = node.kind !== 'question';
    decisionShapeSwitch.checked = !node.isHexagon;
}

export function renderNodeNameFields(graph: EditorGraph, node: EditorNode) {
    const parentId = getParentQuestionId(graph, node.id);
    const parentText = parentId === undefined ? 'parent: none' : `- parent: ${parentId}`;
    nodeParentLabel.textContent = node.kind === 'choice' ? parentText : '';
    nodeNameInput.value = getNodeNamePart(graph, node);
    renderNameCheck({ fullId: node.id });
    nodeNotesInput.value = decodeLabelLineBreaks(node.note);
}

export function renderNodeAlignFields(graph: EditorGraph, node: EditorNode) {
    const nodeAlign = getNodeAlign(graph.lines, node.id);
    nodeTextInput.style.textAlign = nodeAlign.justification;
    for (const button of nodeAlignRow.querySelectorAll('button')) {
        const isJustificationPressed = button.dataset.justification === nodeAlign.justification;
        const isAlignmentPressed = button.dataset.alignment === nodeAlign.alignment;
        button.setAttribute('aria-pressed', String(isJustificationPressed || isAlignmentPressed));
    }
}

export function renderNodeRowVisibility(graph: EditorGraph, node: EditorNode, previewing: boolean) {
    // Retired Category/Color inputs; a class picker (any node kind) replaces them below.
    // nodeTypeRow.hidden = previewing || node.kind !== 'block';
    // nodeTypeColorRow.hidden = previewing;
    // nodeTypeInput.value = node.kind === 'block' ? nodeType : '';
    // nodeTypeColorInput.value = colorForNode(node);
    nodeClassRow.hidden = previewing;
    nodeLevelRow.hidden = previewing;
    nodeLevelSelect.value = String(node.level ?? '');
    const source = graph.lines.join('\n');
    nodeLevelSelect.disabled = !!findClassDef(source, findClassOfNode(source, node.id) ?? '')?.isLevelsOff;
    nodeAlignRow.hidden = previewing;
    nodeNotesRow.hidden = previewing;
    if (!previewing)
        renderClassPicker(node);
}
