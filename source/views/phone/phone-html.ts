import { codeBox, phoneDiagramBox } from '../../app/dom.ts';
import './phone-resize.ts';
// import type { Edge } from '../../app/dom.ts';
import type { Edge } from '../../model/editor-types.ts';
import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { phonePath, state } from '../../app/state.ts';
import { choicesOf } from '../../model/graph-slice.ts';
import { buildClassStyleIndex, findNodeStyle, type ClassStyleIndex } from '../../model/class-style-index.ts';
// import { isPhoneAwaitingStartNode, isPhoneShowingHistory, type Row } from './phone-render.ts';
// import { findRoots, isPhoneAwaitingStartNode, isPhoneShowingHistory, type Row } from '../../model/phone-render.ts';
import { isPhoneAwaitingStartNode, isPhoneShowingHistory, listStartNodes, type Row } from '../../model/phone-render.ts';
import { buildRows } from '../../model/phone-rows.ts';
import { decodeLabelQuotes } from '../../model/editor-parse.ts';
import { getNodeAlign } from '../../model/node-align.ts';
import { CODE_BLOCK_STYLE, CODE_LINE_BREAK_PATTERN, FENCED_CODE_BLOCK_PATTERN } from '../../model/label-code.ts';
// import { isViewLimitingEdits } from '../../model/path-view-model.ts';
// import { findUndoDecisionId } from '../../actions/navigation/path-view.ts';
import { findUndoDecisionId, isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';
import { findMainParentId, findMainPathParentId, listParentIds, listShownIds, listSideParentIds, listSidePath } from '../../model/phone-side-paths.ts';

// How long after a click the phone keeps the animated border on the clicked node; matches the CSS animation length.
const PHONE_CLICKED_BORDER_MS = 3000;

const UNCLASSED_PHONE_STYLE = 'background:repeating-linear-gradient(45deg, #f4b4b4 0 8px, #fde8e8 8px 16px)';

// Rebuilt once per renderPhone() call (see bottom of this file) instead of per row.
let classIndex: ClassStyleIndex = { assignments: new Map(), defsByName: new Map() };

// Color now comes from the node's mermaid class, not state.typeColors/state.nodeTypes.
function getPhoneNodeAppearance(node: EditorNode, graph: EditorGraph) {
  const classStyle = findNodeStyle(classIndex, node.id);
  const textAlignStyle = `;text-align:${getNodeAlign(graph.lines, node.id).justification}`;
  if (!classStyle)
    return { boxStyle: UNCLASSED_PHONE_STYLE + textAlignStyle, labelStyle: '' };
  return { boxStyle: `background:${classStyle.fill};border:2px solid ${classStyle.stroke}${textAlignStyle}`, labelStyle: '' };
}

function encodeHtml(text: string) {
  const withAmp = text.replace(/&/g, '&amp;');
  const withLt = withAmp.replace(/</g, '&lt;');
  const withGt = withLt.replace(/>/g, '&gt;');
  const withQuote = withGt.replace(/"/g, '&quot;');
  // return withQuote.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
  return withQuote;
}

// A stored line break splits the text first; the codes of each line are read after it.
function buildLinesHtml(storedText: string) {
  return storedText.split(CODE_LINE_BREAK_PATTERN).map((line) => encodeHtml(decodeLabelQuotes(line))).join('<br>');
}

// The fences of a code block need their backticks; the other codes are read line by line.
function getLabelOf(id: string, graph: EditorGraph) {
  // return decodeLabelQuotes(graph.nodes.get(id)?.label ?? id);
  // return (graph.nodes.get(id)?.label ?? id).replace(/#96;/g, '`');
  // An empty text shows the block name.
  return (graph.nodes.get(id)?.label || id).replace(/#96;/g, '`');
}

// Text in single backticks shows as a code span; the backticks stay in the file.
// The lines between two fences of three backticks show as one left-justified code block.
function getLabelHtml(id: string, graph: EditorGraph) {
  return getTextHtml(getLabelOf(id, graph));
}

// The one drawing rule for the stored text of a block or of a note.
function getTextHtml(storedText: string) {
  // const pieces = getLabelOf(id, graph).split(FENCED_CODE_BLOCK_PATTERN);
  const pieces = storedText.split(FENCED_CODE_BLOCK_PATTERN);
  const htmlPieces: string[] = [];
  for (const [index, piece] of pieces.entries()) {
    const isCodeBlock = index % 2 === 1;
    if (isCodeBlock) {
      // const codeLines = piece.split(CODE_LINE_BREAK_PATTERN).map(encodeHtml);
      // htmlPieces.push(`<code class="phone-code-block" style="${CODE_BLOCK_STYLE}">${codeLines.join('<br>')}</code>`);
      htmlPieces.push(`<code class="phone-code-block" style="${CODE_BLOCK_STYLE}">${buildLinesHtml(piece)}</code>`);
      continue;
    }
    // htmlPieces.push(encodeHtml(piece).replace(/\\n/g, '<br>').replace(/`([^`]+)`/g, '<code>$1</code>'));
    htmlPieces.push(buildLinesHtml(piece).replace(/`([^`]+)`/g, '<code>$1</code>'));
  }
  return htmlPieces.join('');
}

// The node name and its copy button, at the top left of a block.
function buildNodeNameHtml(nodeId: string) {
  const name = encodeHtml(nodeId);
  return `<div class="phone-node-name"><div class="phone-node-id">${name}</div><button type="button" class="phone-copy-name" data-copy-name="${name}" aria-label="Copy the node name">📋</button></div>`;
}

// Capture phase and stopPropagation: the click on the copy button only copies.
async function copyPhoneNodeName(event: Event) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-copy-name]');
  if (!button)
    return;
  event.stopPropagation();
  await navigator.clipboard.writeText(button.dataset.copyName!);
}
phoneDiagramBox.addEventListener('click', copyPhoneNodeName, true);

// The arrow at the left of a button points down at the node under the button.
const BUTTON_ARROW_HTML = '<i class="phone-button-arrow"></i>';

// A node with a note has a mark above it; a tap on the mark opens the note above the mark.
// function buildNoteAreaHtml(nodeId: string, graph: EditorGraph) {
function buildNoteParts(nodeId: string, graph: EditorGraph) {
  const note = graph.nodes.get(nodeId)?.note;
  if (!note)
    // return '';
    return undefined;
  const key = `${state.loadedPath}|note:${nodeId}`;
  const isOpen = state.phoneOpenKeys.has(key);
  const text = isOpen ? 'hide' : 'note';
  // const mark = `<button type="button" class="phone-undo phone-side-badge phone-note-mark" data-open-toggle="${encodeHtml(key)}" data-note-of="${nodeId}">${text}</button>`;
  // const mark = `<button type="button" class="phone-undo phone-side-badge phone-note-mark" data-open-toggle="${encodeHtml(key)}" data-note-of="${nodeId}"><span>${text}</span></button>`;
  const mark = `<button type="button" class="phone-undo phone-side-badge phone-note-mark" data-open-toggle="${encodeHtml(key)}" data-note-of="${nodeId}">${BUTTON_ARROW_HTML}<span>${text}</span></button>`;
  const noteBox = isOpen ? `<div class="phone-note" data-note-of="${nodeId}">${getTextHtml(note)}</div>` : '';
  // return `<div class="phone-note-area"><div class="phone-side-badges">${mark}</div>${noteBox}</div>`;
  return { mark, noteBox };
}

// The note of a choice sits in the cell of the choice.
function buildNoteAreaHtml(nodeId: string, graph: EditorGraph) {
  const noteParts = buildNoteParts(nodeId, graph);
  if (!noteParts)
    return '';
  return `<div class="phone-note-area">${noteParts.noteBox}<div class="phone-side-badges">${noteParts.mark}</div></div>`;
}

// A choice with a note shares one cell with its note, so the note is as wide as the choice.
function addChoiceNote(buttonHtml: string, choiceId: string, flex: string, graph: EditorGraph) {
  const noteAreaHtml = buildNoteAreaHtml(choiceId, graph);
  if (!noteAreaHtml)
    return buttonHtml;
  // return `<div class="phone-choice-cell" style="flex:${flex}">${buttonHtml}${noteAreaHtml}</div>`;
  return `<div class="phone-choice-cell" style="flex:${flex}">${noteAreaHtml}${buttonHtml}</div>`;
}

function buildChoiceButtonsHtml(choices: string[], row: Row, graph: EditorGraph) {
  const isPast = row.status === 'past';
  const declinedCount = choices.length - 1;
  const declinedPct = 30 / declinedCount;
  const buttons: string[] = [];
  for (const choiceId of choices) {
    const label = getLabelHtml(choiceId, graph);
    const isActive = row.status === 'active';
    if (isActive) {
      // buttons.push(`<button type="button" class="phone-choice" data-node-id="${choiceId}" data-choose="${choiceId}">${label}</button>`);
      buttons.push(addChoiceNote(`<button type="button" class="phone-choice" data-node-id="${choiceId}" data-choose="${choiceId}">${label}</button>`, choiceId, '1 0 100px', graph));
      continue;
    }
    if (!isPast)
      continue;
    const isChosen = choiceId === row.chosenChoiceId;
    if (isChosen) {
      // buttons.push(`<button type="button" class="phone-choice phone-choice-chosen" style="flex:0 1 70%" data-node-id="${choiceId}">${label}</button>`);
      // buttons.push(addChoiceNote(`<button type="button" class="phone-choice phone-choice-chosen" style="flex:0 1 70%" data-node-id="${choiceId}">${label}</button>`, choiceId, '0 1 70%', graph));
      // The span lifts the text of a passed choice above the mask.
      buttons.push(addChoiceNote(`<button type="button" class="phone-choice phone-choice-chosen" style="flex:0 1 70%" data-node-id="${choiceId}"><span>${label}</span></button>`, choiceId, '0 1 70%', graph));
      continue;
    }
    const style = `style="flex:0 1 ${declinedPct}%"`;
    const canRevert = row.revertIndex !== undefined;
    if (canRevert)
      // buttons.push(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" data-revert="${row.revertIndex}:${choiceId}">&#8634; ${label}</button>`);
      // buttons.push(addChoiceNote(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" data-revert="${row.revertIndex}:${choiceId}">&#8634; ${label}</button>`, choiceId, `0 1 ${declinedPct}%`, graph));
      buttons.push(addChoiceNote(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" data-revert="${row.revertIndex}:${choiceId}"><span>&#8634; ${label}</span></button>`, choiceId, `0 1 ${declinedPct}%`, graph));
    else
      // buttons.push(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" disabled>${label}</button>`);
      // buttons.push(addChoiceNote(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" disabled>${label}</button>`, choiceId, `0 1 ${declinedPct}%`, graph));
      buttons.push(addChoiceNote(`<button type="button" class="phone-choice phone-choice-declined" ${style} data-node-id="${choiceId}" disabled><span>${label}</span></button>`, choiceId, `0 1 ${declinedPct}%`, graph));
  }
  return `<div class="phone-choice-row">${buttons.join('')}</div>`;
}

function buildRowHtml(row: Row, graph: EditorGraph, edges: Edge[], isMasked: boolean): string {
  const node = graph.nodes.get(row.id);
  if (!node)
    return '';
  if (row.status === 'block') {
    const blockClass = isMasked ? 'phone-block phone-block-past' : 'phone-block';
    const { boxStyle, labelStyle } = getPhoneNodeAppearance(node, graph);
    // return `<div class="${blockClass}" data-node-id="${row.id}" style="${boxStyle}"><span style="${labelStyle}">${getLabelHtml(row.id, graph)}</span></div>`;
    // return `<div class="${blockClass}" data-node-id="${row.id}" style="${boxStyle}"><span style="${labelStyle}">${getLabelHtml(row.id, graph)}</span></div>${buildNoteAreaHtml(row.id, graph)}`;
    // return `<div class="${blockClass}" data-node-id="${row.id}" style="${boxStyle}">${buildNodeNameHtml(row.id)}<span style="${labelStyle}">${getLabelHtml(row.id, graph)}</span></div>${buildNoteAreaHtml(row.id, graph)}`;
    return `<div class="${blockClass}" data-node-id="${row.id}" style="${boxStyle}">${buildNodeNameHtml(row.id)}<span style="${labelStyle}">${getLabelHtml(row.id, graph)}</span></div>`;
  }
  const choices = choicesOf(row.id, edges);
  const activeAttr = row.status === 'active' ? ' data-active-question' : '';
  const { boxStyle: questionBoxStyle, labelStyle: questionLabelStyle } = getPhoneNodeAppearance(node, graph);
  // const question = `<div class="phone-question" data-node-id="${row.id}"${activeAttr} style="${questionBoxStyle}"><span style="${questionLabelStyle}">${getLabelHtml(row.id, graph)}</span></div>`;
  const question = `<div class="phone-question" data-node-id="${row.id}"${activeAttr} style="${questionBoxStyle}">${buildNodeNameHtml(row.id)}<span style="${questionLabelStyle}">${getLabelHtml(row.id, graph)}</span></div>`;
  const wrapClass = isMasked ? 'phone-decision phone-decision-past' : 'phone-decision';
  const isAutoPicked = row.status === 'past' && choices.length === 1;
  const buttonsHtml = isAutoPicked ? '' : buildChoiceButtonsHtml(choices, row, graph);
  // return `<div class="${wrapClass}">${question}<div class="phone-choice-count">${choices.length} choices</div>${buttonsHtml}</div>`;
  // return `<div class="${wrapClass}">${question}${buildNoteAreaHtml(row.id, graph)}<div class="phone-choice-count">${choices.length} choices</div>${buttonsHtml}</div>`;
  return `<div class="${wrapClass}">${question}<div class="phone-choice-count">${choices.length} choices</div>${buttonsHtml}</div>`;
}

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

const SIDE_ARROW_HTML = '<div class="phone-side-arrow">&#8595;</div>';

function buildSidePathHtml(sidePath: string[], shownIds: Set<string>, edges: Edge[], graph: EditorGraph): string {
  const parts: string[] = [];
  for (const [index, nodeId] of sidePath.entries()) {
    const previousId = sidePath[index - 1];
    const sideAreaHtml = buildSideAreaHtml(nodeId, previousId, shownIds, edges, graph);
    // parts.push(sideAreaHtml);
    // The side area goes after the arrow, so its button row stands directly above its node.
    // A side area draws its own arrow; a choice sits right under its decision.
    // if (sideAreaHtml === '') {
    if (!sideAreaHtml.includes('phone-merge-area')) {
      if (previousId !== undefined) {
        const isChoiceOfPrevious = graph.nodes.get(nodeId)!.kind === 'choice' && graph.nodes.get(previousId)!.kind === 'question';
        if (!isChoiceOfPrevious)
          parts.push(SIDE_ARROW_HTML);
      }
    }
    parts.push(sideAreaHtml);
    parts.push(buildSideNodeHtml(nodeId, graph));
  }
  return `<div class="phone-side-path">${parts.join('')}${SIDE_ARROW_HTML}</div>`;
}

// The opened side blocks above a node, then one row of buttons for its side paths and its note.
function buildSideAreaHtml(nodeId: string, mainParentId: string | undefined, shownIds: Set<string>, edges: Edge[], graph: EditorGraph, isPastDecision = false): string {
  const parentIds = listParentIds(nodeId, edges);
  // if (parentIds.length < 2)
  //   return '';
  const sideParentIds = parentIds.length < 2 ? [] : listSideParentIds(nodeId, mainParentId, edges);
  const paths: string[] = [];
  const buttons: string[] = [];
  // for (const parentId of parentIds) {
  //   if (parentId === mainParentId)
  //     continue;
  // for (const parentId of listSideParentIds(nodeId, mainParentId, edges)) {
  for (const parentId of sideParentIds) {
    const sidePath = listSidePath(parentId, edges, shownIds);
    if (sidePath.length === 0)
      continue;
    // The file path in the key keeps a side path closed in another file with the same node names.
    const key = `${state.loadedPath}|${parentId}>${nodeId}`;
    // const isOpen = state.phoneOpenSidePaths.has(key);
    const isOpen = state.phoneOpenKeys.has(key);
    const text = isOpen ? 'hide' : `(${sidePath.length})`;
    // buttons.push(`<button type="button" class="phone-undo phone-side-badge" data-side-toggle="${encodeHtml(key)}">${text}</button>`);
    // buttons.push(`<button type="button" class="phone-undo phone-side-badge" data-open-toggle="${encodeHtml(key)}">${text}</button>`);
    buttons.push(`<button type="button" class="phone-undo phone-side-badge" data-open-toggle="${encodeHtml(key)}">${BUTTON_ARROW_HTML}${text}</button>`);
    if (isOpen)
      paths.push(buildSidePathHtml(sidePath, new Set([...shownIds, ...sidePath]), edges, graph));
  }
  const hasSideButtons = buttons.length > 0;
  // A choice shows its note in its own cell.
  const noteParts = graph.nodes.get(nodeId)?.kind === 'choice' ? undefined : buildNoteParts(nodeId, graph);
  if (noteParts) {
    // The note of a passed decision has the same mask as its decision.
    const noteBox = isPastDecision && noteParts.noteBox ? `<div class="phone-decision-past">${noteParts.noteBox}</div>` : noteParts.noteBox;
    paths.push(noteBox);
    buttons.push(isPastDecision ? `<div class="phone-decision-past">${noteParts.mark}</div>` : noteParts.mark);
  }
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

// The one rule for the phone top bar: a button is enabled only when it has an action to take.
// function buildTopBarHtml(graph: EditorGraph, rowCount: number) {
function buildTopBarHtml(edges: Edge[], graph: EditorGraph, rowCount: number) {
  let canUndo = phonePath.length > 0;
  // let canReset = canUndo || state.phoneStartNodeId !== null || state.phoneFocusNodeId !== null;
  // With one start block, a chosen start changes nothing on screen.
  let hasChosenStart = false;
  // if (findRoots(edges).length > 1)
  if (listStartNodes(edges, graph, state.phoneStartNodeId).length > 1)
    hasChosenStart = state.phoneStartNodeId !== null;
  let canReset = canUndo || hasChosenStart || state.phoneFocusNodeId !== null;
  const canWritePath = rowCount > 0;
  const view = state.filteredRouteView;
  if (view?.kind === 'onePath') {
    canUndo = findUndoDecisionId(view, graph) !== undefined;
    canReset = canUndo || view.startDigit !== 0;
  }
  if (view?.kind === 'downstream') {
    if (isViewLimitingEdits(view)) {
      // With a filter on, the phone Undo and Reset are the view's Back and Reset.
      canUndo = view.clickHistory.length > 0;
      canReset = true;
    }
  }
  const undoAttribute = canUndo ? '' : ' disabled';
  const resetAttribute = canReset ? '' : ' disabled';
  const writePathAttribute = canWritePath ? '' : ' disabled';
  return `<div id="phoneTopBar"><button type="button" class="phone-undo" data-undo${undoAttribute}>&#8630; Undo</button><button type="button" class="phone-undo" data-reset-decisions${resetAttribute}>Reset decisions</button><button type="button" class="phone-undo" data-write-path${writePathAttribute}>Write path</button></div>`;
}

export function renderPhone(edges: Edge[], graph: EditorGraph) {
  classIndex = buildClassStyleIndex(codeBox.value);
  // if (isPhoneShowingHistory()) {
  if (isPhoneShowingHistory(state)) {
    // if (isPhoneAwaitingStartNode(edges)) {
    // if (isPhoneAwaitingStartNode(edges, phonePath, state.phoneStartNodeId)) {
    if (isPhoneAwaitingStartNode(edges, graph, phonePath, state.phoneStartNodeId)) {
      // phoneDiagramBox.innerHTML = '<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>';
      // phoneDiagramBox.innerHTML = `${buildTopBarHtml(graph, 0)}<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>`;
      phoneDiagramBox.innerHTML = `${buildTopBarHtml(edges, graph, 0)}<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>`;
      return;
    }
  }
  const rows = buildRows(edges, graph);
  let lastPastIndex = -1;
  let hasOpenQuestion = false;
  for (let i = 0; i < rows.length; i++) {
    const isPast = rows[i].status === 'past';
    if (isPast)
      lastPastIndex = i;
    const isOpenQuestion = rows[i].status === 'active';
    if (isOpenQuestion)
      hasOpenQuestion = true;
  }
  // A finished path has no open question, so everything scrolls.
  const historyParts: string[] = [];
  const footerParts: string[] = [];
  const shownIds = listShownIds(rows);
  // Before the first answer, the footer starts at the open question, so every node above it is history.
  let firstFixedIndex = lastPastIndex + 1;
  if (lastPastIndex < 0)
    firstFixedIndex = rows.findIndex((row) => row.status === 'active');
  for (let i = 0; i < rows.length; i++) {
    const isMasked = i <= lastPastIndex;
    const html = buildRowHtml(rows[i], graph, edges, isMasked);
    // const isAfterLastAnswer = i > lastPastIndex;
    const isAfterLastAnswer = i >= firstFixedIndex;
    const isFixedInPlace = isAfterLastAnswer ? hasOpenQuestion : false;
    const target = isFixedInPlace ? footerParts : historyParts;
    // target.push(html);
    const mainParentId = findMainParentId(rows[i - 1], rows[i].id);
    // target.push(buildSideAreaHtml(rows[i].id, mainParentId, shownIds, edges, graph) + html);
    const isPastDecision = isMasked && rows[i].status !== 'block';
    target.push(buildSideAreaHtml(rows[i].id, mainParentId, shownIds, edges, graph, isPastDecision) + html);
  }
  const hasFixedRows = footerParts.length > 0;
  if (lastPastIndex >= 0) {
    if (hasFixedRows)
      footerParts.unshift('<hr class="phone-separator">');
  }
  // const hasAnswer = phonePath.length > 0;
  // const topBar = hasAnswer ? '<div id="phoneTopBar"><button type="button" class="phone-undo" data-undo>&#8630; Undo</button><button type="button" class="phone-undo" data-reset-decisions>Reset decisions</button><button type="button" class="phone-undo" data-write-path>Write path</button></div>' : '';
  // A view that limits edits keeps the bar on screen, greyed out, while its route has no answer.
  // const isBarShown = hasAnswer || isViewLimitingEdits(state.pathView);
  // const disabledAttribute = hasAnswer ? '' : ' disabled';
  // const topBar = isBarShown ? `<div id="phoneTopBar"><button type="button" class="phone-undo" data-undo${disabledAttribute}>&#8630; Undo</button><button type="button" class="phone-undo" data-reset-decisions${disabledAttribute}>Reset decisions</button><button type="button" class="phone-undo" data-write-path${disabledAttribute}>Write path</button></div>` : '';
  // const topBar = buildTopBarHtml(graph, rows.length);
  const topBar = buildTopBarHtml(edges, graph, rows.length);
  phoneDiagramBox.innerHTML = `${topBar}<div id="phoneHistory">${historyParts.join('')}</div><div id="phoneFooter">${footerParts.join('')}</div>`;
  const historyBox = phoneDiagramBox.querySelector<HTMLElement>('#phoneHistory');
  if (historyBox)
    historyBox.scrollTop = historyBox.scrollHeight;
  const footerBox = phoneDiagramBox.querySelector<HTMLElement>('#phoneFooter');
  if (footerBox)
    footerBox.scrollTop = footerBox.scrollHeight;
  const hasClickedNode = state.phoneClickedNodeId !== null;
  if (hasClickedNode) {
    const isClickRecent = Date.now() - state.phoneClickedAtMs < PHONE_CLICKED_BORDER_MS;
    if (isClickRecent) {
      const clickedEl = phoneDiagramBox.querySelector(`[data-node-id="${state.phoneClickedNodeId}"]`);
      if (clickedEl)
        clickedEl.classList.add('phone-clicked');
    }
  }
}
