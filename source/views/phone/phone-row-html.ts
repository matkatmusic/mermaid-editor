import type { Edge, EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { getChoicesOf } from '../../model/graph-slice.ts';
import type { Row } from '../../model/phone-history-rows.ts';
import { buildNodeNameHtml, getLabelHtml } from './phone-text-html.ts';
import { getPhoneNodeAppearance } from './phone-node-appearance.ts';
import { addChoiceNote } from './phone-note-html.ts';

function buildActiveChoiceHtml(choiceId: string, graph: EditorGraph) {
    const label = getLabelHtml(choiceId, graph);
    return addChoiceNote(`<button type="button" class="phone-choice" data-node-id="${choiceId}" data-choose="${choiceId}">${label}</button>`, choiceId, '1 0 100px', graph);
}

function buildChosenChoiceHtml(choiceId: string, graph: EditorGraph) {
    const label = getLabelHtml(choiceId, graph);
    // The span lifts the text of a passed choice above the mask.
    return addChoiceNote(`<button type="button" class="phone-choice phone-choice-chosen" style="flex:0 1 70%" data-node-id="${choiceId}"><span>${label}</span></button>`, choiceId, '0 1 70%', graph);
}

function buildDeclinedChoiceHtml(choiceId: string, revertIndex: number | undefined, declinedPct: number, graph: EditorGraph) {
    const label = getLabelHtml(choiceId, graph);
    const style = `style="flex:0 1 ${declinedPct}%"`;
    const canRevert = revertIndex !== undefined;
    if (canRevert)
        return addChoiceNote(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" data-revert="${revertIndex}:${choiceId}"><span>&#8634; ${label}</span></button>`, choiceId, `0 1 ${declinedPct}%`, graph);
    return addChoiceNote(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" disabled><span>${label}</span></button>`, choiceId, `0 1 ${declinedPct}%`, graph);
}

function buildChoiceButtonHtml(choiceId: string, row: Row, declinedPct: number, graph: EditorGraph) {
    if (row.status === 'active')
        return buildActiveChoiceHtml(choiceId, graph);
    if (row.status !== 'past')
        return undefined;
    const isChosen = choiceId === row.chosenChoiceId;
    if (isChosen)
        return buildChosenChoiceHtml(choiceId, graph);
    return buildDeclinedChoiceHtml(choiceId, row.revertIndex, declinedPct, graph);
}

function buildChoiceButtonsHtml(choices: string[], row: Row, graph: EditorGraph) {
    const declinedCount = choices.length - 1;
    const declinedPct = 30 / declinedCount;
    const buttons: string[] = [];
    for (const choiceId of choices) {
        const buttonHtml = buildChoiceButtonHtml(choiceId, row, declinedPct, graph);
        if (buttonHtml)
            buttons.push(buttonHtml);
    }
    return `<div class="phone-choice-row">${buttons.join('')}</div>`;
}

function buildBlockRowHtml(row: Row, node: EditorNode, graph: EditorGraph, isMasked: boolean) {
    const blockClass = isMasked ? 'phone-block phone-block-past' : 'phone-block';
    const { boxStyle, labelStyle } = getPhoneNodeAppearance(node, graph);
    return `<div class="${blockClass}" data-node-id="${row.id}" style="${boxStyle}">${buildNodeNameHtml(row.id)}<span style="${labelStyle}">${getLabelHtml(row.id, graph)}</span></div>`;
}

function buildDecisionRowHtml(row: Row, node: EditorNode, graph: EditorGraph, edges: Edge[], isMasked: boolean) {
    const choices = getChoicesOf(row.id, edges);
    const activeAttr = row.status === 'active' ? ' data-active-question' : '';
    const { boxStyle: questionBoxStyle, labelStyle: questionLabelStyle } = getPhoneNodeAppearance(node, graph);
    const question = `<div class="phone-question" data-node-id="${row.id}"${activeAttr} style="${questionBoxStyle}">${buildNodeNameHtml(row.id)}<span style="${questionLabelStyle}">${getLabelHtml(row.id, graph)}</span></div>`;
    const wrapClass = isMasked ? 'phone-decision phone-decision-past' : 'phone-decision';
    const isAutoPicked = row.status === 'past' && choices.length === 1;
    const buttonsHtml = isAutoPicked ? '' : buildChoiceButtonsHtml(choices, row, graph);
    return `<div class="${wrapClass}">${question}<div class="phone-choice-count">${choices.length} choices</div>${buttonsHtml}</div>`;
}

export function buildRowHtml(row: Row, graph: EditorGraph, edges: Edge[], isMasked: boolean): string {
    const node = graph.nodes.get(row.id);
    if (!node)
        return '';
    if (row.status === 'block')
        return buildBlockRowHtml(row, node, graph, isMasked);
    return buildDecisionRowHtml(row, node, graph, edges, isMasked);
}
