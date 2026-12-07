function getPhoneFrameStyle(): string {
    return `  #phoneWorkspace { flex: none; min-width: 0; min-height: 0; padding: 12px; box-sizing: border-box; border-left: 1px solid var(--line); display: flex; align-items: center; justify-content: center; background: var(--bg-card); }
  #phoneWorkspace[hidden] { display: none; }
  #phoneOutput { position: relative; aspect-ratio: 9 / 19.5; width: auto; height: 100%; max-width: 100%; max-height: 100%; border: 8px solid var(--border-strong); border-radius: 24px; overflow: hidden; display: flex; flex-direction: column; background: var(--bg); }
  #phoneDiagramWrap { position: relative; flex: 1; min-height: 0; }
  #phoneDiagram { height: 100%; display: flex; flex-direction: column; }
  #phoneHistory { flex: 1 1 0; min-height: 0; overflow-y: auto; }
  #phoneFooter { flex: 0 1 auto; min-height: 0; max-height: 50%; overflow-y: auto; }
  .phone-block, .phone-question { width: 100%; box-sizing: border-box; padding: 16px 12px; color: #000; text-align: center; font: 14px/1.4 system-ui, sans-serif; }
  .phone-block { border-bottom: 1px solid var(--border-mid); width: calc(100% - 16px); overflow-x: auto; margin: 8px; }
  .phone-question { font-weight: 600; }`;
}

function getPhoneNodeNameStyle(): string {
    return `  /*
    The node name sits in the top padding of its block, above the grey mask of a passed block.
  */
  .phone-block, .phone-question { position: relative; }
  .phone-node-name { position: absolute; z-index: 1; top: 0; left: 4px; right: 4px; display: flex; gap: 4px; align-items: center; color: #000; font: 11px/14px system-ui, sans-serif; text-align: left; }
  .phone-node-id { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .phone-copy-name { flex: none; border: none; background: none; padding: 0; font: 11px/14px system-ui, sans-serif; cursor: pointer; }
  /*
    The mask of the light setting is dark, so the name of a passed block is white there.
  */`;
}

function getPhonePassedBlockStyle(): string {
    return `  body:not(.dark) .phone-block-past .phone-node-name, body:not(.dark) .phone-decision-past .phone-node-name { color: #fff; }
  /*
    The text of a passed block lies above the mask too, so the mask dims only the colors.
  */
  .phone-block-past > span, .phone-decision-past :is(.phone-question > span, .phone-choice > span, .phone-note-mark > span, .phone-choice-count, .phone-note) { position: relative; z-index: 1; }
  body:not(.dark) .phone-block-past > span, body:not(.dark) .phone-decision-past :is(.phone-question > span, .phone-choice > span, .phone-note-mark > span, .phone-choice-count, .phone-note) { color: #fff; }
  body.dark .phone-decision-past :is(.phone-choice-count, .phone-note) { color: #000; }
  /*
    The count of an open decision lies on the phone background, which is white in the light setting.
  */`;
}

function getPhoneChoiceStyle(): string {
    return `  body:not(.dark) .phone-decision:not(.phone-decision-past) .phone-choice-count { color: #000; }
  /*
    The block text keeps each space, as typed.
  */
  .phone-block span, .phone-question span, .phone-choice { white-space: pre-wrap; }
  .phone-choice-row { display: flex; width: 100%; gap: 8px; padding: 8px; box-sizing: border-box; overflow-x: auto; }
  .phone-choice-count { padding: 0 8px; color: #fff; font: 11px/1.3 system-ui, sans-serif; }
  .phone-choice { flex: 1 0 100px; box-sizing: border-box; border: none; border-radius: 8px; background: #eee; color: #000; padding: 14px 8px; font: 13px/1.3 system-ui, sans-serif; cursor: pointer; }
  .phone-choice-chosen { background: #9ed7a4; cursor: default; order: -1; }
  .phone-choice-declined { background: repeating-linear-gradient(45deg, #d8d8d8, #d8d8d8 6px, #c8c8c8 6px, #c8c8c8 12px); }
  .phone-choice-declined:not(:disabled) { cursor: pointer; }`;
}

function getPhoneTopBarStyle(): string {
    return `  /* #phoneTopBar { flex: 0 0 10%; display: flex; gap: 8px; align-items: center; justify-content: center; border-bottom: 1px solid var(--border-mid); } */
  #phoneTopBar { flex: 0 0 5%; display: flex; gap: 8px; align-items: center; justify-content: center; border-bottom: 1px solid var(--border-mid); }
  .phone-undo { border: none; border-radius: 8px; background: #eee; color: #000; padding: 8px 14px; font: 13px/1.3 system-ui, sans-serif; cursor: pointer; }
  .phone-undo:disabled { opacity: 0.45; cursor: default; }
  #phoneDiagram.writing-all-paths [data-write-path] { pointer-events: none; opacity: 0.5; }
  #phoneDiagram button { transition: transform 80ms, box-shadow 80ms; }
  #phoneDiagram button:not(:disabled):hover { box-shadow: 0 0 0 2px var(--select-stroke); }
  #phoneDiagram button:not(:disabled):active { transform: translateY(3px); }
  .phone-decision-past, .phone-block-past { position: relative; }
  .phone-decision-past::after, .phone-block-past::after { content: ""; position: absolute; inset: 0; background: var(--mask); pointer-events: none; }`;
}

function getPhoneStartPromptStyle(): string {
    return `  /* #phoneStartPrompt { padding: 40px 24px; text-align: center; color: #000; font: 16px/1.4 system-ui, sans-serif; } */
  #phoneStartPrompt { padding: 40px 24px; text-align: center; color: var(--text); font: 16px/1.4 system-ui, sans-serif; }
  .phone-clicked { animation: phone-clicked-pulse 0.75s ease-in-out 4; }
  @keyframes phone-clicked-pulse { 0%, 100% { outline: 4px solid transparent; } 50% { outline: 4px solid #ff9800; } }
  .phone-separator { display: block; height: 20px; border: none; background: #000; margin: 0; }
  .phone-side-area { display: flex; color: var(--text); }
  /*
    The long line from the node above, at the left of the side paths.
  */`;
}

function getPhoneMainArrowStyle(): string {
    return `  /* .phone-main-arrow { flex: 0 0 32px; position: relative; min-height: 36px; } */
  /*
    The arrow is as tall as the button row, and never makes the row taller.
  */
  .phone-main-arrow { flex: 0 0 32px; position: relative; }
  .phone-main-arrow::before { content: ""; position: absolute; left: 24px; top: 0; bottom: 2px; border-left: 1px solid currentColor; }
  .phone-main-arrow::after { content: ""; position: absolute; left: 21px; bottom: 2px; width: 6px; height: 6px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); }`;
}

export function getPhoneBlockStyle(): string {
    const styleParts = [getPhoneFrameStyle(), getPhoneNodeNameStyle(), getPhonePassedBlockStyle(), getPhoneChoiceStyle(), getPhoneTopBarStyle(), getPhoneStartPromptStyle(), getPhoneMainArrowStyle()];
    return styleParts.join("\n");
}
