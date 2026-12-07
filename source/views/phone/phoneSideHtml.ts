import type { Edge, EditorGraph } from '../../model/editorTypes.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { findMainPathParentId, listParentIds, listSideParentIds, listSidePath } from '../../model/phoneSidePaths.ts';
import { buildNodeNameHtml, encodeHtml, getLabelHtml } from './phoneTextHtml.ts';
import { getPhoneNodeAppearance } from './phoneNodeAppearance.ts';
import { getButtonArrowHtml, addChoiceNote, buildNoteParts } from './phoneNoteHtml.ts';

function buildSideNodeHtml(nodeId: string, graph: EditorGraph) {
    const node = graph.nodes.get(nodeId)!;
    if (node.kind === 'choice')
    // return `<div class="phone-choice-row"><button type="button" class="phone-choice phone-choice-chosen" data-node-id="${nodeId}">${getLabelHtml(nodeId, graph)}</button></div>`;
        return `<div class="phone-choice-row">${addChoiceNote(`<button type="button" class="phone-choice phone-choice-chosen" data-node-id="${nodeId}">${getLabelHtml(nodeId, graph)}</button>`, nodeId, '1 0 100px', graph)}</div>`;
    const boxClass = node.kind === 'question' ? 'phone-question' : 'phone-block';
    const { boxStyle, labelStyle } = getPhoneNodeAppearance(node, graph);
    // return `<div class="${boxClass}" data-node-id="${nodeId}" style="${boxStyle}"><span style="${labelStyle}">${getLabelHtml(nodeId, graph)}</span></div>`;
    // return `<div class="${boxClass}" data-node-id="${nodeId}" style="${boxStyle}"><span style="${labelStyle}">${getLabelHtml(nodeId, graph)}</span></div>${buildNoteAreaHtml(nodeId, graph)}`;
    // return `<div class="${boxClass}" data-node-id="${nodeId}" style="${boxStyle}">${buildNodeNameHtml(nodeId)}<span style="${labelStyle}">${getLabelHtml(nodeId, graph)}</span></div>${buildNoteAreaHtml(nodeId, graph)}`;
    return `<div class="${boxClass}" data-node-id="${nodeId}" style="${boxStyle}">${buildNodeNameHtml(nodeId)}<span style="${labelStyle}">${getLabelHtml(nodeId, graph)}</span></div>`;
}

// const SIDE_ARROW_HTML = '<div class="phone-side-arrow">&#8595;</div>';
function getSideArrowHtml() {
    return '<div class="phone-side-arrow">&#8595;</div>';
}

// The side area goes after the arrow, so its button row sits above its node.  No arrow here: a merge area draws its own, and a choice sits right under its decision.
function getSideArrowBeforeAreaHtml(sideAreaHtml: string, nodeId: string, previousId: string | undefined, graph: EditorGraph): string {
    const hasMergeArea = sideAreaHtml.includes('phone-merge-area');
    if (hasMergeArea)
        return '';
    if (previousId === undefined)
        return '';
    const isChoiceOfPrevious = graph.nodes.get(nodeId)!.kind === 'choice' && graph.nodes.get(previousId)!.kind === 'question';
    if (isChoiceOfPrevious)
        return '';
    return getSideArrowHtml();
}

function buildSidePathHtml(sidePath: string[], shownIds: Set<string>, edges: Edge[], graph: EditorGraph): string {
    const parts: string[] = [];
    for (const [index, nodeId] of sidePath.entries()) {
        const previousId = sidePath[index - 1];
        const sideAreaHtml = buildSideAreaHtml(nodeId, previousId, shownIds, edges, graph);
        parts.push(getSideArrowBeforeAreaHtml(sideAreaHtml, nodeId, previousId, graph));
        parts.push(sideAreaHtml);
        parts.push(buildSideNodeHtml(nodeId, graph));
    }
    return `<div class="phone-side-path">${parts.join('')}${getSideArrowHtml()}</div>`;
}

function buildSideBadgeHtml(key: string, sidePathLength: number, isOpen: boolean): string {
    const text = isOpen ? 'hide' : `(${sidePathLength})`;
    // return `<button type="button" class="phone-undo phone-side-badge" data-side-toggle="${encodeHtml(key)}">${text}</button>`;
    // return `<button type="button" class="phone-undo phone-side-badge" data-open-toggle="${encodeHtml(key)}">${text}</button>`;
    return `<button type="button" class="phone-undo phone-side-badge" data-open-toggle="${encodeHtml(key)}">${getButtonArrowHtml()}${text}</button>`;
}

function collectSidePathParts(nodeId: string, sideParentIds: string[], shownIds: Set<string>, edges: Edge[], graph: EditorGraph) {
    const paths: string[] = [];
    const buttons: string[] = [];
    const state = getState();
    for (const parentId of sideParentIds) {
        const sidePath = listSidePath(parentId, edges, shownIds);
        if (sidePath.length === 0)
            continue;
        // The file path in the key keeps a side path closed in another file with the same node names.
        const key = `${state.loadedPath}|${parentId}>${nodeId}`;
        // const isOpen = state.phoneOpenSidePaths.has(key);
        const isOpen = state.phoneOpenKeys.has(key);
        buttons.push(buildSideBadgeHtml(key, sidePath.length, isOpen));
        if (isOpen)
            paths.push(buildSidePathHtml(sidePath, new Set([...shownIds, ...sidePath]), edges, graph));
    }
    return { paths, buttons };
}

function addNotePartsToSideArea(paths: string[], buttons: string[], nodeId: string, isPastDecision: boolean, graph: EditorGraph): void {
    // A choice shows its note in its own cell.
    const noteParts = graph.nodes.get(nodeId)?.kind === 'choice' ? undefined : buildNoteParts(nodeId, graph);
    if (noteParts) {
        // The note of a passed decision has the same mask as its decision.
        const noteBox = isPastDecision && noteParts.noteBox ? `<div class="phone-decision-past">${noteParts.noteBox}</div>` : noteParts.noteBox;
        paths.push(noteBox);
        buttons.push(isPastDecision ? `<div class="phone-decision-past">${noteParts.mark}</div>` : noteParts.mark);
    }
}

// The opened side blocks above a node, then one row of buttons for its side paths and its note.
export function buildSideAreaHtml(nodeId: string, mainParentId: string | undefined, shownIds: Set<string>, edges: Edge[], graph: EditorGraph, isPastDecision = false): string {
    const parentIds = listParentIds(nodeId, edges);
    // if (parentIds.length < 2)
    //   return '';
    const sideParentIds = parentIds.length < 2 ? [] : listSideParentIds(nodeId, mainParentId, edges);
    const { paths, buttons } = collectSidePathParts(nodeId, sideParentIds, shownIds, edges, graph);
    const hasSideButtons = buttons.length > 0;
    addNotePartsToSideArea(paths, buttons, nodeId, isPastDecision, graph);
    if (buttons.length === 0)
        return '';
    // const hasMainArrow = parentIds.some((id) => id === mainParentId);
    // const hasMainArrow = findMainPathParentId(nodeId, mainParentId, edges) !== undefined;
    const hasMainArrow = hasSideButtons && findMainPathParentId(nodeId, mainParentId, edges) !== undefined;
    const mainArrow = hasMainArrow ? '<div class="phone-main-arrow"></div>' : '';
    const areaClass = hasSideButtons ? 'phone-side-area phone-merge-area' : 'phone-side-area';
    // return `<div class="phone-side-area">${mainArrow}<div class="phone-side-column">${paths.join('')}<div class="phone-side-badges">${buttons.join('')}</div></div></div>`;
    return `<div class="${areaClass}">${mainArrow}<div class="phone-side-column">${paths.join('')}<div class="phone-side-badges">${buttons.join('')}</div></div></div>`;
}
