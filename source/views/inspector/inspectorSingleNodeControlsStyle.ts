export function getInspectorAlignRowStyle(): string {
    return `  /* Retired by task 98 layout change: the align buttons moved into the kind row.
  #nodeAlignRow { order: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 13px; }
  #nodeAlignRow[hidden] { display: none; }
  */
  #nodeAlignRow { display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; }
  #nodeAlignRow[hidden] { display: none; }
  #nodeAlignRow > span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .align-button-row { display: flex; gap: 4px; }
  .align-button-row button { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-light); color: var(--text); cursor: pointer; }
  .align-button-row button[aria-pressed="true"] { background: var(--select-stroke); border-color: var(--select-stroke); color: var(--bg); }
  .align-button-row button:focus-visible { outline: 2px solid var(--select-stroke); outline-offset: 2px; }
  #inspectorBottomRow #destinationRow:not([hidden]) { flex: 1 1 240px; min-width: 0; }
  #classPickerList { top: auto; bottom: 100%; }`;
}

export function getInspectorGridStyle(): string {
    return `  .inspector-grid:not([hidden]) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .inspector-grid button { padding: 2.5px 10px; }
  /* Task 153 first design, replaced by the user's size and colors:
  #nodeInspectorActions button { display: flex; align-items: center; justify-content: center; width: 44px; height: 36px; padding: 2px; }
  #nodeInspectorActions svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  #nodeInspectorActions svg .new { stroke-dasharray: 3 2; }
  #nodeInspectorActions svg .decision { fill: #e29138; }
  #nodeInspectorActions svg .selected { stroke: #3fa24a; stroke-width: 2.5; }
  #nodeInspectorActions svg .joined { stroke: #3fa24a; }
  #nodeInspectorActions svg .plus { stroke-width: 2.5; }
  #nodeInspectorActions svg .cross { stroke: var(--error); stroke-width: 2.5; }
  */`;
}

export function getInspectorButtonsRowStyle(): string {
    return `  /* #nodeInspectorButtonsRow button { display: flex; align-items: center; justify-content: center; width: 54px; height: 44px; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; } */
  /* #nodeInspectorButtonsRow button { display: flex; align-items: center; justify-content: center; width: 66px; height: 54px; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; } */
  /*
    height: auto replaces the 36px of the "#nodeInspectorActions button" rule.
  */
  #nodeInspectorButtonsRow button { display: flex; align-items: center; justify-content: center; flex: 0 1 66px; min-width: 0; height: auto; aspect-ratio: 66 / 54; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; }
  #nodeInspectorButtonsRow button[hidden] { display: none; }
  #nodeInspectorButtonsRow button:disabled svg { opacity: 0.35; }
  /* #nodeInspectorButtonsRow svg { width: 100%; height: 100%; fill: none; stroke: #000; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; } */
  #nodeInspectorButtonsRow svg { width: 48px; height: 40px; max-width: 100%; max-height: 100%; fill: none; stroke: #000; }
  #nodeInspectorButtonsRow svg .new { stroke: #2e8b3a; stroke-dasharray: 3 2; }
  #nodeInspectorButtonsRow svg .dashed { stroke-dasharray: 3 2; }
  /* No heavy fills: #nodeInspectorButtonsRow svg .decision { fill: #e29138; } */`;
}

export function getInspectorButtonIconsStyle(): string {
    return `  #nodeInspectorButtonsRow svg .joined { stroke: #2e8b3a; }
  /* Line widths now come from the rules at the end of this style, in screen px:
  #nodeInspectorButtonsRow svg .selected { stroke: #1565c0; stroke-width: 2.5; }
  #nodeInspectorButtonsRow svg .plus { stroke: #2e8b3a; stroke-width: 2.5; }
  #nodeInspectorButtonsRow svg .cross { stroke: #d50000; stroke-width: 2.5; }
  #nodeInspectorButtonsRow svg .light-cross { stroke: #ff8a80; stroke-width: 2.5; }
  */
  #nodeInspectorButtonsRow svg .selected { stroke: #1565c0; }
  #nodeInspectorButtonsRow svg .plus { stroke: #2e8b3a; }
  #nodeInspectorButtonsRow svg .removed { stroke: #d50000; }
  #nodeInspectorButtonsRow svg .cross { stroke: #d50000; }
  #nodeInspectorButtonsRow svg .feet { fill: #1565c0; stroke: none; }`;
}

export function getInspectorDestinationStyle(): string {
    return `  /*
    A held button moves, so the user sees that the click reached it.
  */
  #nodeInspectorButtonsRow button:active:not(:disabled), #nodeAlignRow button:active:not(:disabled) { transform: translate(2px, 2px); }
  .inspector-destination-row:not([hidden]) { display: flex; align-items: center; gap: 6px; }
  .inspector-destination-row select { flex: 1; min-width: 0; padding: 6px 8px; font: inherit; }
  .inspector-destination-row { position: relative; }
  .inspector-destination-row input { flex: 1; min-width: 0; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; font: inherit; }
  #destinationList { position: absolute; left: 0; right: 0; bottom: 100%; z-index: 25; max-height: 40vh; overflow: auto; display: flex; flex-direction: column; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.25); }
  #destinationList[hidden] { display: none; }
  .destination-option { flex-shrink: 0; padding: 6px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
  .destination-option:hover, .destination-option[aria-selected="true"] { background: var(--bg-light); }`;
}

export function getInspectorClassPickerStyle(): string {
    return `  .span-2 { grid-column: 1 / -1; }
  #nodeInspectorDismissBtn { margin: 8px; }
  .class-swatch { flex: none; display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 2px solid #999; box-sizing: border-box; }
  #classPicker { position: relative; flex: 1; min-width: 0; }
  #classPickerBtn { display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; background: var(--bg); color: var(--text); font: inherit; cursor: pointer; }
  #classPickerList { position: absolute; /* top: 100%; overridden below (line 81) to open upward; kept here collapses the list to 2px */ left: 0; min-width: 100%; width: max-content; z-index: 25; display: flex; flex-direction: column; /* max-height: 220px; retired by task 105: the script sets the height from the room in the window */ overflow: auto; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.25); }
  #classPickerList[hidden] { display: none; }
  .class-picker-row { display: flex; align-items: center; gap: 6px; white-space: nowrap; padding: 6px 8px; border: none; background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
  .class-picker-row:hover { background: var(--bg-light); }`;
}
