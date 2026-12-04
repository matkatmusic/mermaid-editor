export const phoneStyle = `  #phoneWorkspace { flex: none; min-width: 0; min-height: 0; padding: 12px; box-sizing: border-box; border-left: 1px solid var(--line); display: flex; align-items: center; justify-content: center; background: var(--bg-card); }
  #phoneWorkspace[hidden] { display: none; }
  #phoneOutput { position: relative; aspect-ratio: 9 / 19.5; width: auto; height: 100%; max-width: 100%; max-height: 100%; border: 8px solid var(--border-strong); border-radius: 24px; overflow: hidden; display: flex; flex-direction: column; background: var(--bg); }
  #phoneDiagramWrap { position: relative; flex: 1; min-height: 0; }
  #phoneDiagram { height: 100%; display: flex; flex-direction: column; }
  #phoneHistory { flex: 1 1 0; min-height: 0; overflow-y: auto; }
  #phoneFooter { flex: 0 1 auto; min-height: 0; max-height: 50%; overflow-y: auto; }
  .phone-block, .phone-question { width: 100%; box-sizing: border-box; padding: 16px 12px; color: #000; text-align: center; font: 14px/1.4 system-ui, sans-serif; }
  .phone-block { border-bottom: 1px solid var(--border-mid); width: calc(100% - 16px); overflow-x: auto; margin: 8px; }
  .phone-question { font-weight: 600; }
  /* The node name sits in the top padding of its block, above the grey mask of a passed block. */
  .phone-block, .phone-question { position: relative; }
  .phone-node-name { position: absolute; z-index: 1; top: 0; left: 4px; right: 4px; display: flex; gap: 4px; align-items: center; color: #000; font: 11px/14px system-ui, sans-serif; text-align: left; }
  .phone-node-id { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .phone-copy-name { flex: none; border: none; background: none; padding: 0; font: 11px/14px system-ui, sans-serif; cursor: pointer; }
  /* The mask of the light setting is dark, so the name of a passed block is white there. */
  body:not(.dark) .phone-block-past .phone-node-name, body:not(.dark) .phone-decision-past .phone-node-name { color: #fff; }
  /* The text of a passed block lies above the mask too, so the mask dims only the colors. */
  .phone-block-past > span, .phone-decision-past :is(.phone-question > span, .phone-choice > span, .phone-note-mark > span, .phone-choice-count, .phone-note) { position: relative; z-index: 1; }
  body:not(.dark) .phone-block-past > span, body:not(.dark) .phone-decision-past :is(.phone-question > span, .phone-choice > span, .phone-note-mark > span, .phone-choice-count, .phone-note) { color: #fff; }
  body.dark .phone-decision-past :is(.phone-choice-count, .phone-note) { color: #000; }
  /* The count of an open decision lies on the phone background, which is white in the light setting. */
  body:not(.dark) .phone-decision:not(.phone-decision-past) .phone-choice-count { color: #000; }
  /* The block text keeps each space, as typed. */
  .phone-block span, .phone-question span, .phone-choice { white-space: pre-wrap; }
  .phone-choice-row { display: flex; width: 100%; gap: 8px; padding: 8px; box-sizing: border-box; overflow-x: auto; }
  .phone-choice-count { padding: 0 8px; color: #fff; font: 11px/1.3 system-ui, sans-serif; }
  .phone-choice { flex: 1 0 100px; box-sizing: border-box; border: none; border-radius: 8px; background: #eee; color: #000; padding: 14px 8px; font: 13px/1.3 system-ui, sans-serif; cursor: pointer; }
  .phone-choice-chosen { background: #9ed7a4; cursor: default; order: -1; }
  .phone-choice-declined { background: repeating-linear-gradient(45deg, #d8d8d8, #d8d8d8 6px, #c8c8c8 6px, #c8c8c8 12px); }
  .phone-choice-declined:not(:disabled) { cursor: pointer; }
  /* #phoneTopBar { flex: 0 0 10%; display: flex; gap: 8px; align-items: center; justify-content: center; border-bottom: 1px solid var(--border-mid); } */
  #phoneTopBar { flex: 0 0 5%; display: flex; gap: 8px; align-items: center; justify-content: center; border-bottom: 1px solid var(--border-mid); }
  .phone-undo { border: none; border-radius: 8px; background: #eee; color: #000; padding: 8px 14px; font: 13px/1.3 system-ui, sans-serif; cursor: pointer; }
  .phone-undo:disabled { opacity: 0.45; cursor: default; }
  #phoneDiagram.writing-all-paths [data-write-path] { pointer-events: none; opacity: 0.5; }
  #phoneDiagram button { transition: transform 80ms, box-shadow 80ms; }
  #phoneDiagram button:not(:disabled):hover { box-shadow: 0 0 0 2px var(--select-stroke); }
  #phoneDiagram button:not(:disabled):active { transform: translateY(3px); }
  .phone-decision-past, .phone-block-past { position: relative; }
  .phone-decision-past::after, .phone-block-past::after { content: ""; position: absolute; inset: 0; background: var(--mask); pointer-events: none; }
  /* #phoneStartPrompt { padding: 40px 24px; text-align: center; color: #000; font: 16px/1.4 system-ui, sans-serif; } */
  #phoneStartPrompt { padding: 40px 24px; text-align: center; color: var(--text); font: 16px/1.4 system-ui, sans-serif; }
  .phone-clicked { animation: phone-clicked-pulse 0.75s ease-in-out 4; }
  @keyframes phone-clicked-pulse { 0%, 100% { outline: 4px solid transparent; } 50% { outline: 4px solid #ff9800; } }
  .phone-separator { display: block; height: 20px; border: none; background: #000; margin: 0; }
  .phone-side-area { display: flex; color: var(--text); }
  /* The long line from the node above, at the left of the side paths. */
  /* .phone-main-arrow { flex: 0 0 32px; position: relative; min-height: 36px; } */
  /* The arrow is as tall as the button row, and never makes the row taller. */
  .phone-main-arrow { flex: 0 0 32px; position: relative; }
  .phone-main-arrow::before { content: ""; position: absolute; left: 24px; top: 0; bottom: 2px; border-left: 1px solid currentColor; }
  .phone-main-arrow::after { content: ""; position: absolute; left: 21px; bottom: 2px; width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); }
  .phone-side-column { flex: 1; min-width: 0; margin-left: auto; }
  .phone-side-path { margin: 4px 0 0 20px; }
  /* .phone-side-path .phone-block { margin: 0 8px; width: calc(100% - 16px); padding: 10px 8px; } */
  /* 14px at the top makes room for the node name. */
  .phone-side-path .phone-block { margin: 0 8px; width: calc(100% - 16px); padding: 14px 8px 10px; }
  .phone-side-path .phone-choice { cursor: pointer; }
  .phone-side-arrow { text-align: center; font: 18px/1.2 system-ui, sans-serif; }
  /* .phone-side-badges { display: flex; justify-content: flex-end; gap: 8px; padding: 4px 16px; } */
  .phone-side-badges { display: flex; justify-content: flex-end; gap: 8px; padding: 2px 16px; }
  /* .phone-side-badge { min-width: 64px; } */
  .phone-side-badge { min-width: 64px; padding-block: 0; }
  .phone-decision:not(.phone-decision-past) .phone-question { font-size: 20px; margin-top: 20px; margin-bottom: 20px; }
  .phone-decision:not(.phone-decision-past) .phone-choice { font-size: 17px; }
  /* Code text in the Phone view is as small as the text of a picked choice button (.phone-choice, 13px), in every row. */
  #phoneDiagram code { overflow-wrap: anywhere; font-size: 13px; }
  .phone-note { box-sizing: border-box; padding: 10px 12px; border: 1px solid var(--border-mid); color: var(--text); text-align: left; white-space: pre-wrap; overflow-x: auto; font: 14px/1.4 system-ui, sans-serif; }
  /* A note sits directly under its block, in the width of the block. */
  .phone-block:has(+ .phone-note-area), .phone-decision .phone-question:has(+ .phone-note-area) { margin-bottom: 0; }
  .phone-block + .phone-note-area .phone-note { margin: 0 8px; }
  /* A button row gets its space only from its own padding, so the nodes next to it add none. */
  .phone-block:has(+ .phone-side-area) { margin-bottom: 0; }
  .phone-decision:has(+ .phone-side-area) > .phone-choice-row:last-child { padding-bottom: 0; }
  :is(.phone-side-area, .phone-note-area) + .phone-block { margin-top: 0; }
  :is(.phone-side-area, .phone-note-area) + .phone-decision .phone-question:first-child { margin-top: 0; }
  .phone-note-area + .phone-side-area .phone-side-column > .phone-side-badges:first-child { padding-top: 0; }
  .phone-note-area > .phone-note:last-child { margin-bottom: 2px; }
  .phone-choice-cell > .phone-choice { width: 100%; }
  .phone-choice-cell .phone-side-badges { padding: 4px 0; }
  .phone-choice-cell:has(> .phone-choice-chosen) { order: -1; }
  /* The arrow below an open side path lies in the button row, under the centre of the path, which has a 20px left margin. */
  /* .phone-side-path:has(+ .phone-side-badges) > .phone-side-arrow:last-child { display: none; } */
  /* .phone-side-path + .phone-side-badges { position: relative; } */
  /* .phone-side-path + .phone-side-badges::before { content: ""; position: absolute; left: calc(50% + 10px); top: 0; bottom: 2px; border-left: 1px solid currentColor; } */
  /* .phone-side-path + .phone-side-badges::after { content: ""; position: absolute; left: calc(50% + 7px); bottom: 2px; width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); } */
  /* The piece above that row adds no space of its own. */
  /* .phone-side-path:has(+ .phone-side-badges) > .phone-choice-row:nth-last-child(2) { padding-bottom: 0; } */
  /* .phone-side-path:has(+ .phone-side-badges) > :nth-last-child(2) .phone-note { margin-bottom: 0; } */
  /* An opened side block has no arrow of its own: the arrow of the button points at the node. */
  .phone-side-path:has(+ .phone-side-badges, + .phone-note, + .phone-decision-past) > .phone-side-arrow:last-child { display: none; }
  .phone-side-path:has(+ .phone-side-badges, + .phone-note, + .phone-decision-past) > .phone-choice-row:nth-last-child(2) { padding-bottom: 0; }
  .phone-side-column > .phone-note { margin: 0 8px; }
  /* A decision has no side margin, so its note has none. */
  .phone-side-area:has(+ .phone-decision) > .phone-side-column > .phone-note { margin: 0; }
  .phone-side-badges { column-gap: 16px; }
  .phone-side-badges > .phone-decision-past { display: flex; }
  .phone-choice-cell .phone-side-badges { padding: 2px 0; }
  .phone-choice-row:has(> .phone-choice-cell) { align-items: flex-end; }
  /* The arrow goes left from the middle of its button, then down to the node. It adds no height to the row. */
  .phone-side-badge { position: relative; }
  .phone-button-arrow { position: absolute; right: 100%; top: 50%; bottom: -2px; width: 10px; margin-right: 2px; box-sizing: border-box; border-top: 1px solid currentColor; border-left: 1px solid currentColor; color: var(--text); }
  .phone-button-arrow::after { content: ""; position: absolute; left: -4px; bottom: 0; width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); }
  /* The arrow of a choice in a passed decision lies on the mask, so it has the colors of the note text. */
  .phone-decision-past .phone-choice-cell .phone-button-arrow { z-index: 1; }
  body:not(.dark) .phone-decision-past .phone-choice-cell .phone-button-arrow { color: #fff; }
  body.dark .phone-decision-past .phone-choice-cell .phone-button-arrow { color: #000; }
  /* The dragged left edge sets the width; these limits hold with and without a drag. */
  #phoneWorkspace { position: relative; min-width: 25vw; max-width: 40vw; }
  #phoneOutput { flex: 1 1 auto; min-width: 0; }
  #phoneResizeHandle { position: absolute; top: 0; bottom: 0; left: -3px; width: 6px; z-index: 5; cursor: col-resize; }`;

export const phoneMarkup = `  <div id="phoneWorkspace">
    <div id="phoneResizeHandle"></div>
    <div id="phoneOutput">
    <div id="phoneDiagramWrap">
      <div id="phoneDiagram"></div>
    </div>
    </div>
  </div>`;

export function insertPhone(parent: Element) {
    const style = document.createElement("style");
    style.textContent = phoneStyle;
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", phoneMarkup);
}
