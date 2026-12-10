function getSidePathBlockStyle(): string {
    return `  .phone-side-column { flex: 1; min-width: 0; margin-left: auto; }
  .phone-side-path { margin: 4px 0 0 20px; }
  /* .phone-side-path .phone-block { margin: 0 8px; width: calc(100% - 16px); padding: 10px 8px; } */
  /*
    14px at the top makes room for the node name.
  */
  .phone-side-path .phone-block { margin: 0 8px; width: calc(100% - 16px); padding: 14px 8px 10px; }
  .phone-side-path .phone-choice { cursor: pointer; }
  .phone-side-arrow { text-align: center; font: 18px/1.2 system-ui, sans-serif; }
  /* .phone-side-badges { display: flex; justify-content: flex-end; gap: 8px; padding: 4px 16px; } */
  .phone-side-badges { display: flex; justify-content: flex-end; gap: 8px; padding: 2px 16px; }`;
}

function getSideBadgeAndDecisionStyle(): string {
    return `  /* .phone-side-badge { min-width: 64px; } */
  .phone-side-badge { min-width: 64px; padding-block: 0; }
  .phone-decision:not(.phone-decision-past) .phone-question { font-size: 20px; margin-top: 20px; margin-bottom: 20px; }
  .phone-decision:not(.phone-decision-past) .phone-choice { font-size: 17px; }
  /*
    Code text in every row is as small as a picked choice button (13px).
  */
  #phoneDiagram code { overflow-wrap: anywhere; font-size: 13px; }`;
}

function getSideNoteStyle(): string {
    return `  .phone-note { box-sizing: border-box; padding: 10px 12px; border: 1px solid var(--border-mid); color: var(--text); text-align: left; white-space: pre-wrap; overflow-x: auto; font: 14px/1.4 system-ui, sans-serif; }
  /*
    A note sits directly under its block, in the width of the block.
  */
  .phone-block:has(+ .phone-note-area), .phone-decision .phone-question:has(+ .phone-note-area) { margin-bottom: 0; }
  .phone-block + .phone-note-area .phone-note { margin: 0 8px; }`;
}

function getButtonRowSpacingStyle(): string {
    return `  /*
    A button row gets its space only from its own padding, so the nodes next to it add none.
  */
  .phone-block:has(+ .phone-side-area) { margin-bottom: 0; }
  .phone-decision:has(+ .phone-side-area) > .phone-choice-row:last-child { padding-bottom: 0; }
  :is(.phone-side-area, .phone-note-area) + .phone-block { margin-top: 0; }
  :is(.phone-side-area, .phone-note-area) + .phone-decision .phone-question:first-child { margin-top: 0; }
  .phone-note-area + .phone-side-area .phone-side-column > .phone-side-badges:first-child { padding-top: 0; }
  .phone-note-area > .phone-note:last-child { margin-bottom: 2px; }
  .phone-choice-cell > .phone-choice { width: 100%; }
  .phone-choice-cell .phone-side-badges { padding: 4px 0; }
  .phone-choice-cell:has(> .phone-choice-chosen) { order: -1; }`;
}

function getOpenSidePathArrowStyle(): string {
    return `  /* The arrow below an open side path lies in the button row, under the path centre. */
  /* .phone-side-path:has(+ .phone-side-badges) > .phone-side-arrow:last-child { display: none; } */
  /* .phone-side-path + .phone-side-badges { position: relative; } */
  /* .phone-side-path + .phone-side-badges::before { content: ""; position: absolute; left: calc(50% + 10px); top: 0; bottom: 2px; border-left: 1px solid currentColor; } */
  /* .phone-side-path + .phone-side-badges::after { content: ""; position: absolute; left: calc(50% + 7px); bottom: 2px; width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); } */
  /*
    The piece above that row adds no space of its own.
  */
  /* .phone-side-path:has(+ .phone-side-badges) > .phone-choice-row:nth-last-child(2) { padding-bottom: 0; } */
  /* .phone-side-path:has(+ .phone-side-badges) > :nth-last-child(2) .phone-note { margin-bottom: 0; } */`;
}

function getOpenedSideBlockStyle(): string {
    return `  /*
    An opened side block has no arrow of its own: the arrow of the button points at the node.
  */
  .phone-side-path:has(+ .phone-side-badges, + .phone-note, + .phone-decision-past) > .phone-side-arrow:last-child { display: none; }
  .phone-side-path:has(+ .phone-side-badges, + .phone-note, + .phone-decision-past) > .phone-choice-row:nth-last-child(2) { padding-bottom: 0; }
  .phone-side-column > .phone-note { margin: 0 8px; }
  /*
    A decision has no side margin, so its note has none.
  */
  .phone-side-area:has(+ .phone-decision) > .phone-side-column > .phone-note { margin: 0; }
  .phone-side-badges { column-gap: 16px; }
  .phone-side-badges > .phone-decision-past { display: flex; }`;
}

function getButtonArrowStyle(): string {
    return `  .phone-choice-cell .phone-side-badges { padding: 2px 0; }
  .phone-choice-row:has(> .phone-choice-cell) { align-items: flex-end; }
  /*
    The arrow goes left from its button middle, then down to the node. It adds no row height.
  */
  .phone-side-badge { position: relative; }
  .phone-button-arrow { position: absolute; right: 100%; top: 50%; bottom: -2px; width: 10px; margin-right: 2px; box-sizing: border-box; border-top: 1px solid currentColor; border-left: 1px solid currentColor; color: var(--text); }
  .phone-button-arrow::after { content: ""; position: absolute; left: -4px; bottom: 0; width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); }`;
}

function getPastDecisionButtonArrowStyle(): string {
    return `  /*
    The arrow of a choice in a passed decision lies on the mask, so it has the note text colors.
  */
  .phone-decision-past .phone-choice-cell .phone-button-arrow { z-index: 1; }
  body:not(.dark) .phone-decision-past .phone-choice-cell .phone-button-arrow { color: #fff; }
  body.dark .phone-decision-past .phone-choice-cell .phone-button-arrow { color: #000; }`;
}

function getWorkspaceWidthStyle(): string {
    return `  /*
    The dragged left edge sets the width; these limits hold with and without a drag.
  */
  #phoneWorkspace { position: relative; min-width: 25vw; max-width: 40vw; }
  #phoneOutput { flex: 1 1 auto; min-width: 0; }
  #phoneResizeHandle { position: absolute; top: 0; bottom: 0; left: -3px; width: 6px; z-index: 5; cursor: col-resize; }`;
}

export function getPhoneSidePathStyle(): string {
    const styleParts = [
        getSidePathBlockStyle(),
        getSideBadgeAndDecisionStyle(),
        getSideNoteStyle(),
        getButtonRowSpacingStyle(),
        getOpenSidePathArrowStyle(),
        getOpenedSideBlockStyle(),
        getButtonArrowStyle(),
        getPastDecisionButtonArrowStyle(),
        getWorkspaceWidthStyle(),
    ];
    return styleParts.join("\n");
}
