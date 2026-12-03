import { ACTION_ICONS } from './action-icons.ts';

export const inspectorStyle = `  #nodeActions[inert], #nodeInspector [inert] { opacity: 0.5; }
  /* #nodeInspector { position: fixed; z-index: 20; box-sizing: border-box; width: 320px; padding: 12px 16px 16px; background: var(--bg); border: 1px solid var(--line-soft); border-radius: 22px; box-shadow: 0 4px 16px rgba(0,0,0,0.25); font-family: monospace; } */
  /* #nodeInspector { position: relative; box-sizing: border-box; flex: none; display: flex; flex-direction: column; gap: 8px; padding: 8px; border-top: 1px solid var(--line); font-family: monospace; } */
  /* #nodeInspector { position: relative; box-sizing: border-box; flex: none; display: flex; flex-direction: column; gap: 8px; padding: 8px; border-top: 1px solid var(--line); font-family: monospace; font-size: var(--inspector-font-size, 11px); } */
  #nodeInspector { position: relative; box-sizing: border-box; flex: none; display: flex; flex-direction: column; gap: 8px; padding: 8px; border-top: 1px solid var(--line); font-size: var(--inspector-font-size, 11px); }
  /* #nodeInspector input, #nodeInspector select, #nodeInspector textarea, #nodeInspector button { font-size: inherit; } */
  #nodeInspector input, #nodeInspector select, #nodeInspector textarea, #nodeInspector button { font-family: inherit; font-size: inherit; }
  /* #nodeInspector[hidden] { visibility: hidden; } */
  #nodeInspector[hidden] { opacity: 0.5; pointer-events: none; }
  #nodeInspector h2 { display: none; }
  #nodeTextInput { flex: 1; min-width: 0; box-sizing: border-box; resize: none; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; font: inherit; text-align: center; }
  #nodeInspector .inspector-text-row { margin-bottom: 0; }
  /* Retired by task 68: Notes no longer sits beside the Node Name box.
  #nodeIdentityNotesRow { display: flex; align-items: stretch; gap: 8px; flex-wrap: wrap; }
  #nodeIdentityBox { flex: 1 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  #nodeIdentityNotesRow #nodeNotesRow { align-items: stretch; }
  #nodeIdentityNotesRow #nodeNotesInput { align-self: stretch; }
  */
  #nodeIdentityBox { display: flex; flex-direction: column; gap: 4px; }
  #nodeTextNotesRow { flex: 1 1 auto; min-height: 0; display: flex; align-items: stretch; gap: 8px; }
  #nodeTextColumn, #nodeNotesRow { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
  #nodeTextColumn > .inspector-text-row, #nodeNotesRow > .inspector-text-row { flex: 1 1 auto; min-height: 0; align-items: stretch; }
  #nodeTextColumn > .inspector-text-row > span, #nodeNotesRow > .inspector-text-row > span { align-self: center; }
  #nodeInspectorResizeHandle { position: absolute; top: -3px; left: 0; right: 0; height: 6px; z-index: 5; cursor: row-resize; }
  #nodeNotesRow[hidden] { display: none; }
  .inspector-hint { margin-top: 2px; font-size: 10px; line-height: 12px; color: var(--text-quiet); text-align: right; }
  /* #nodeKindRow { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 13px; } */
  #nodeKindRow { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
  #nodeKindRow[hidden], #nodeClassRow[hidden], #nodeLevelRow[hidden], #destinationRow[hidden], #walkBackBtn[hidden] { display: none !important; }
  #nodeKindRow label { display: flex; align-items: center; gap: 4px; }
  #nodeKindRow input[type="checkbox"] { width: 16px; height: 16px; margin: 0; }
  /* The decision shape switch: a native checkbox drawn as a slider; knob left = hexagon, knob right = diamond. */
  #decisionShapeRow[hidden] { display: none; }
  #nodeKindRow #decisionShapeSwitch { appearance: none; width: 34px; height: 18px; border-radius: 9px; background: var(--border-input); position: relative; cursor: pointer; }
  #decisionShapeSwitch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--bg); transition: left 0.15s; }
  #decisionShapeSwitch:checked::after { left: 18px; }
  #decisionShapeSwitch:focus-visible { outline: 2px solid var(--select-stroke); outline-offset: 2px; }
  #nodeNameInput { flex: 1; min-width: 0; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; font: inherit; }
  /* #nodeNameCheck { flex: 0 1 auto; min-width: 0; max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; } */
  #nodeNameCheck { flex: 0 1 auto; min-width: 0; max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #nodeNameCheck.error { color: #b00020; }
  #nodeCopyIdBtn { flex: none; }
  #multiCopyIdsBtn { color: #000; }
  #nodeNotesInput { flex: 1; min-width: 0; box-sizing: border-box; resize: none; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; font: inherit; }
  /* #nodeNotesRow { flex: 1 1 220px; min-width: 220px; } */
  /* #nodeNotesRow[hidden] { display: none; } */
  #inspectorBottomRow { display: flex; align-items: center; gap: 8px; }
  #inspectorBottomRow .inspector-grid:not([hidden]) { display: flex; gap: 8px; flex-wrap: wrap; }
  /* #inspectorBottomRow #nodeInspectorActions { flex: 1 0 100%; min-width: 0; } */
  /* #inspectorBottomRow #nodeInspectorButtonsRow:not([hidden]) { flex: 1 0 100%; min-width: 0; display: flex; flex-wrap: wrap; gap: 8px; } */
  #inspectorBottomRow #nodeInspectorButtonsRow:not([hidden]) { flex: 1 0 100%; min-width: 0; display: flex; flex-wrap: nowrap; gap: 8px; }
  #inspectorBottomRow #nodeInspectorActions:not([hidden]) { display: contents; }
  #inspectorBottomRow .span-2, #nodeInspectorDismissBtn { margin: 0; }
  #nodeInspectorDismissBtn { display: none !important; }
  #inspectorBottomRow { flex-wrap: wrap; }
  #inspectorBottomRow #nodeInspectorControls:not([hidden]) { display: contents; }
  #inspectorBottomRow #nodeClassRow { flex: 1 1 240px; min-width: 0; }
  #inspectorBottomRow #nodeLevelRow { flex: none; }
  #nodeLevelRow[hidden] { display: none; }
  #nodeLevelSelect { padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; background: var(--bg); color: var(--text); font: inherit; }
  /* Retired by task 98 layout change: the align buttons moved into the kind row.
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
  #classPickerList { top: auto; bottom: 100%; }
  .inspector-grid:not([hidden]) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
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
  */
  /* #nodeInspectorButtonsRow button { display: flex; align-items: center; justify-content: center; width: 54px; height: 44px; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; } */
  /* #nodeInspectorButtonsRow button { display: flex; align-items: center; justify-content: center; width: 66px; height: 54px; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; } */
  /* height: auto replaces the 36px of the "#nodeInspectorActions button" rule. */
  #nodeInspectorButtonsRow button { display: flex; align-items: center; justify-content: center; flex: 0 1 66px; min-width: 0; height: auto; aspect-ratio: 66 / 54; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; }
  #nodeInspectorButtonsRow button[hidden] { display: none; }
  #nodeInspectorButtonsRow button:disabled svg { opacity: 0.35; }
  /* #nodeInspectorButtonsRow svg { width: 100%; height: 100%; fill: none; stroke: #000; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; } */
  #nodeInspectorButtonsRow svg { width: 48px; height: 40px; max-width: 100%; max-height: 100%; fill: none; stroke: #000; }
  #nodeInspectorButtonsRow svg .new { stroke: #2e8b3a; stroke-dasharray: 3 2; }
  #nodeInspectorButtonsRow svg .dashed { stroke-dasharray: 3 2; }
  /* No heavy fills: #nodeInspectorButtonsRow svg .decision { fill: #e29138; } */
  #nodeInspectorButtonsRow svg .joined { stroke: #2e8b3a; }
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
  #nodeInspectorButtonsRow svg .feet { fill: #1565c0; stroke: none; }
  /* A held button moves, so the user sees that the click reached it. */
  #nodeInspectorButtonsRow button:active:not(:disabled), #nodeAlignRow button:active:not(:disabled) { transform: translate(2px, 2px); }
  .inspector-destination-row:not([hidden]) { display: flex; align-items: center; gap: 6px; }
  .inspector-destination-row select { flex: 1; min-width: 0; padding: 6px 8px; font: inherit; }
  .inspector-destination-row { position: relative; }
  .inspector-destination-row input { flex: 1; min-width: 0; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; font: inherit; }
  #destinationList { position: absolute; left: 0; right: 0; bottom: 100%; z-index: 25; max-height: 40vh; overflow: auto; display: flex; flex-direction: column; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.25); }
  #destinationList[hidden] { display: none; }
  .destination-option { flex-shrink: 0; padding: 6px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
  .destination-option:hover, .destination-option[aria-selected="true"] { background: var(--bg-light); }
  .span-2 { grid-column: 1 / -1; }
  #nodeInspectorDismissBtn { margin: 8px; }
  .class-swatch { flex: none; display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 2px solid #999; box-sizing: border-box; }
  #classPicker { position: relative; flex: 1; min-width: 0; }
  #classPickerBtn { display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; background: var(--bg); color: var(--text); font: inherit; cursor: pointer; }
  #classPickerList { position: absolute; /* top: 100%; overridden below (line 81) to open upward; kept here collapses the list to 2px */ left: 0; min-width: 100%; width: max-content; z-index: 25; display: flex; flex-direction: column; /* max-height: 220px; retired by task 105: the script sets the height from the room in the window */ overflow: auto; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.25); }
  #classPickerList[hidden] { display: none; }
  .class-picker-row { display: flex; align-items: center; gap: 6px; white-space: nowrap; padding: 6px 8px; border: none; background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
  .class-picker-row:hover { background: var(--bg-light); }
  #multiNodeInspector { position: absolute; inset: 0; box-sizing: border-box; display: flex; gap: 8px; padding: 8px; }
  #multiNodeInspector[hidden] { display: none; }
  #nodeInspector.multi > :not(#multiNodeInspector, #nodeInspectorResizeHandle) { visibility: hidden; }
  #multiNodeIdList { flex: 0 0 40%; min-width: 0; box-sizing: border-box; resize: none; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; }
  /* #multiNodeActions { flex: 1 1 0; min-width: 0; overflow: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; } */
  /* No overflow rule: the list of the class picker reaches above this box. */
  #multiNodeActions { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .multi-node-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  #multiDecisionShapeRow { display: flex; align-items: center; gap: 4px; }
  #multiDecisionShapeRow[hidden], #multiNodeClassRow[hidden], #multiNodeButtons button[hidden] { display: none; }
  #multiDecisionShapeSwitch { appearance: none; width: 34px; height: 18px; margin: 0; border-radius: 9px; background: var(--border-input); position: relative; cursor: pointer; }
  #multiDecisionShapeSwitch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--bg); transition: left 0.15s; }
  #multiDecisionShapeSwitch:checked::after { left: 18px; }
  /* The knob lies in the middle for decisions with different shapes. */
  #multiDecisionShapeSwitch:indeterminate::after { left: 10px; }
  #multiDecisionShapeSwitch:focus-visible { outline: 2px solid var(--select-stroke); outline-offset: 2px; }
  #multiClassPicker { position: relative; flex: 1; min-width: 0; }
  #multiClassPickerBtn { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 30px; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; background: var(--bg); color: var(--text); font: inherit; cursor: pointer; }
  #multiClassPickerList { position: absolute; bottom: 100%; left: 0; min-width: 100%; width: max-content; z-index: 25; display: flex; flex-direction: column; overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 4px; }
  #multiClassPickerList[hidden] { display: none; }
  #multiNodeButtons button { display: flex; align-items: center; justify-content: center; width: 66px; height: 54px; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; }
  #multiNodeButtons button:disabled svg { opacity: 0.35; }
  .button-divider { flex: none; align-self: stretch; width: 1px; background: var(--line); }
  #multiNodeButtons:not(:has(#multiSwapBtn:not([hidden]), #multiLinkBtn:not([hidden]), #multiDetachBtn:not([hidden]), #multiMergeBtn:not([hidden]))) #multiArrowDivider { display: none; }
  /* #multiNodeButtons svg { width: 100%; height: 100%; fill: none; stroke: #000; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; } */
  #multiNodeButtons svg { width: 48px; height: 40px; fill: none; stroke: #000; }
  #multiNodeButtons svg .new { stroke: #2e8b3a; stroke-dasharray: 3 2; }
  #multiNodeButtons svg .dashed { stroke-dasharray: 3 2; }
  #multiNodeButtons svg .joined { stroke: #2e8b3a; }
  /* Line widths now come from the rules below, in screen px:
  #multiNodeButtons svg .selected { stroke: #1565c0; stroke-width: 2.5; }
  #multiNodeButtons svg .cross { stroke: #d50000; stroke-width: 2.5; }
  #multiNodeButtons svg .plus { stroke: #2e8b3a; stroke-width: 2.5; }
  #multiNodeButtons svg text { fill: #000; stroke: none; font: bold 8px system-ui, sans-serif; text-anchor: middle; }
  */
  #multiNodeButtons svg .selected { stroke: #1565c0; }
  #multiNodeButtons svg .removed { stroke: #d50000; }
  #multiNodeButtons svg .cross { stroke: #d50000; }
  #multiNodeButtons svg .plus { stroke: #2e8b3a; }
  #multiNodeButtons svg text { fill: #000; stroke: none; font: 9px system-ui, sans-serif; text-anchor: middle; }
  /* Thin even lines in screen px; only the selected block has a 2 px outline. */
  :is(#nodeInspectorButtonsRow, #multiNodeButtons, .align-button-row) svg * { stroke-width: 1px; vector-effect: non-scaling-stroke; stroke-linecap: round; stroke-linejoin: round; }
  :is(#nodeInspectorButtonsRow, #multiNodeButtons) svg :is(rect.selected, .decision.selected, rect.target) { stroke-width: 2px; }`;

export const inspectorMarkup = `<aside id="nodeInspector" role="dialog" aria-labelledby="nodeInspectorTitle" hidden>
  <div id="nodeInspectorResizeHandle"></div>
  <h2 id="nodeInspectorTitle"></h2>
  <!-- Retired: the free-form Node Identifier box is replaced by the type row and the Node Name box below.
  <label class="inspector-text-row"><span>Node Identifier:</span><input id="nodeIdInput" type="text" spellcheck="false" autocomplete="off"></label>
  <div id="nodeIdError" role="alert" hidden></div>
  -->
  <div id="nodeIdentityBox">
  <div id="nodeKindRow">
    <label><input id="nodeKindStatic" type="checkbox" disabled> Static</label>
    <label><input id="nodeKindQuestion" type="checkbox" disabled> Decision</label>
    <label id="decisionShapeRow" hidden><span aria-hidden="true">⬣</span><input id="decisionShapeSwitch" type="checkbox" role="switch" aria-label="Decision shape: hexagon on the left, diamond on the right"><span aria-hidden="true">🔶</span></label>
    <label><input id="nodeKindChoice" type="checkbox" disabled> Choice</label>
    <span id="nodeParentLabel"></span>
    <div id="nodeAlignRow" hidden>
      <span>Text align</span>
      <div class="align-button-row" role="group" aria-label="Text justification">
        <button type="button" data-justification="left" aria-label="Justify left" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 3.5h12M2 8.5h7M2 12.5h10"/></svg></button>
        <button type="button" data-justification="center" aria-label="Justify center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 3.5h12M4.5 8.5h7M3 12.5h10"/></svg></button>
        <button type="button" data-justification="right" aria-label="Justify right" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 3.5h12M7 8.5h7M4 12.5h10"/></svg></button>
      </div>
      <!-- Retired heavy align pictures:
        <button type="button" data-justification="left" aria-label="Justify left" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M2 8h7M2 12.5h10"/></svg></button>
        <button type="button" data-justification="center" aria-label="Justify center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M4.5 8h7M3 12.5h10"/></svg></button>
        <button type="button" data-justification="right" aria-label="Justify right" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M7 8h7M4 12.5h10"/></svg></button>
        <button type="button" data-alignment="top" aria-label="Align top" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 2.5h12"/><rect x="5" y="5.5" width="6" height="8" rx="1"/></svg></button>
        <button type="button" data-alignment="center" aria-label="Align center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="4" width="6" height="8" rx="1"/><path d="M1.5 8h3M11.5 8h3"/></svg></button>
        <button type="button" data-alignment="bottom" aria-label="Align bottom" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="2.5" width="6" height="8" rx="1"/><path d="M2 13.5h12"/></svg></button>
      -->
      <div class="align-button-row" role="group" aria-label="Text alignment">
        <button type="button" data-alignment="top" aria-label="Align top" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 2.5h12"/><rect x="5.5" y="5.5" width="5" height="8" rx="1"/></svg></button>
        <button type="button" data-alignment="center" aria-label="Align center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="5.5" y="4.5" width="5" height="7" rx="1"/><path d="M1.5 8.5h2M12.5 8.5h2"/></svg></button>
        <button type="button" data-alignment="bottom" aria-label="Align bottom" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="5.5" y="2.5" width="5" height="8" rx="1"/><path d="M2 13.5h12"/></svg></button>
      </div>
    </div>
  </div>
  <label class="inspector-text-row"><span>Node Name:</span><input id="nodeNameInput" type="text" spellcheck="false" autocomplete="off"><div id="nodeNameCheck" role="status"></div><button type="button" id="nodeCopyIdBtn">copy ID</button></label>
  </div>
  <div id="nodeTextNotesRow">
  <div id="nodeTextColumn">
  <!-- <label class="inspector-text-row"><span>Node text:</span><textarea id="nodeTextInput" rows="2"></textarea></label> -->
  <!-- <label class="inspector-text-row"><span>Node text:</span><textarea id="nodeTextInput" rows="3"></textarea></label> -->
  <label class="inspector-text-row"><span>Node text:</span><textarea id="nodeTextInput" rows="6"></textarea></label>
  <div id="nodeTextHint" class="inspector-hint">shift-enter: new line</div>
  </div>
  <div id="nodeNotesRow">
  <label class="inspector-text-row"><span>Notes:</span><textarea id="nodeNotesInput" rows="2"></textarea></label>
  <div id="nodeNotesHint" class="inspector-hint">shift-enter: new line</div>
  </div>
  </div>
  <div id="inspectorBottomRow">
  <div id="nodeClassRow" class="inspector-text-row">
    <span>Class:</span>
    <div id="classPicker">
      <button type="button" id="classPickerBtn"><span id="classPickerSwatch" class="class-swatch"></span><span id="classPickerLabel"></span></button>
      <div id="classPickerList" hidden></div>
    </div>
  </div>
  <label id="nodeLevelRow" class="inspector-text-row"><span>Level:</span><select id="nodeLevelSelect"><option value="">none</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>
  <!-- Retired by task 98 layout change: the align buttons moved into #nodeKindRow.
  <div id="nodeAlignRow" hidden>
    <span>Text align</span>
    <div class="align-button-row" role="group" aria-label="Text justification">
      <button type="button" data-justification="left" aria-label="Justify left" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M2 8h7M2 12.5h10"/></svg></button>
      <button type="button" data-justification="center" aria-label="Justify center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M4.5 8h7M3 12.5h10"/></svg></button>
      <button type="button" data-justification="right" aria-label="Justify right" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M7 8h7M4 12.5h10"/></svg></button>
    </div>
    <div class="align-button-row" role="group" aria-label="Text alignment">
      <button type="button" data-alignment="top" aria-label="Align top" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 2.5h12"/><rect x="5" y="5.5" width="6" height="8" rx="1"/></svg></button>
      <button type="button" data-alignment="center" aria-label="Align center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="4" width="6" height="8" rx="1"/><path d="M1.5 8h3M11.5 8h3"/></svg></button>
      <button type="button" data-alignment="bottom" aria-label="Align bottom" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="2.5" width="6" height="8" rx="1"/><path d="M2 13.5h12"/></svg></button>
    </div>
  </div>
  -->
  <div id="nodeInspectorControls" class="inspector-grid">
    <button id="nodeInspectorDismissBtn" class="span-2">Cancel</button>
    <label id="destinationRow" class="inspector-destination-row span-2"><span>Destination:</span><input id="destinationInput" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="destinationList" autocomplete="off" spellcheck="false"><select id="destinationSelect" hidden tabindex="-1"></select><div id="destinationList" role="listbox" hidden></div></label>
    <!-- Moved by task 106 into the buttons row: <button id="walkBackBtn" class="span-2">Walk back</button> -->
  </div>
  <!-- Task 153 replaced the words with a picture: <button id="walkBackBtn" type="button" title="Select the node that comes before this node. If more than one node comes before it, a list asks which one.">Walk back</button> -->
  <!-- Task 178 old order of the row: the Walk back button first, then the nodeInspectorActions div. -->
  <!-- Task 193 moved Walk back to the header, so the row is hidden: <div id="nodeInspectorButtonsRow"><div id="nodeInspectorActions" class="inspector-grid"></div><button id="walkBackBtn" type="button" title="Walk back: select the node that comes before this node. If more than one node comes before it, a list asks which one." aria-label="Walk back"><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['walk-back']}</svg></button></div> -->
  <div id="nodeInspectorButtonsRow" hidden><div id="nodeInspectorActions" class="inspector-grid"></div></div>
  <div id="nodeInspectorRemovalPreview" class="inspector-grid" hidden>
    <button id="nextRemovalPathBtn">Next replacement path</button>
    <button id="confirmRemoveQuestionBtn">Confirm removal</button>
    <button id="cancelRemoveQuestionBtn" class="span-2">Cancel removal</button>
  </div>
  </div>
  <div id="multiNodeInspector" hidden>
    <textarea id="multiNodeIdList" readonly wrap="off" spellcheck="false" aria-label="Selected node IDs"></textarea>
    <div id="multiNodeActions">
      <div class="multi-node-row">
        <label class="inspector-text-row"><span>Level:</span><select id="multiNodeLevelSelect"></select></label>
        <label id="multiDecisionShapeRow" hidden><span aria-hidden="true">⬣</span><input id="multiDecisionShapeSwitch" type="checkbox" role="switch" aria-label="Decision shape: hexagon on the left, diamond on the right"><span aria-hidden="true">🔶</span></label>
      </div>
      <div id="multiNodeAlignRow" class="multi-node-row"></div>
      <div id="multiNodeClassRow" class="inspector-text-row">
        <span>Class:</span>
        <div id="multiClassPicker">
          <button type="button" id="multiClassPickerBtn"><span id="multiClassPickerSwatch" class="class-swatch"></span><span id="multiClassPickerLabel"></span></button>
          <div id="multiClassPickerList" hidden></div>
        </div>
      </div>
      <div id="multiNodeButtons" class="multi-node-row">
        <!-- Task 188: the graph actions are in the right-click menu (viewport-menu.ts).
        <button type="button" data-action="remove" title="Connect Parent to Child and Delete Node" aria-label="Connect Parent to Child and Delete Node"><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['remove']}</svg></button>
        <button type="button" data-action="remove-disconnect-child" title="Disconnect Child and Delete Node" aria-label="Disconnect Child and Delete Node"><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['remove-disconnect-child']}</svg></button>
        <span class="button-divider" role="separator" aria-orientation="vertical"></span>
        <button type="button" id="multiSwapBtn" title="Swap Positions" aria-label="Swap Positions" hidden><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['swap-nodes']}</svg></button>
        <button type="button" id="multiLinkBtn" title="Link: add an arrow from the first selected node to the second" aria-label="Link the two nodes" hidden><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['link-nodes']}</svg></button>
        <button type="button" id="multiDetachBtn" aria-label="Detach the middle node from the chain"><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['detach-node']}</svg></button>
        <button type="button" id="multiMergeBtn" aria-label="Merge a node into the chain"><svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS['merge-node']}</svg></button>
        <span id="multiArrowDivider" class="button-divider" role="separator" aria-orientation="vertical"></span>
        -->
        <button type="button" id="multiCopyIdsBtn">copy IDs</button>
      </div>
    </div>
  </div>
</aside>`;

export const inspectorRetiredTemplateMarkup = `<!--
  Moved into #centerColumn under #output. A template, not a comment: the retired comment inside cannot nest.
-->
<template>
<aside id="nodeInspector" role="dialog" aria-labelledby="nodeInspectorTitle" hidden>
  <h2 id="nodeInspectorTitle"></h2>
  <label class="inspector-text-row"><span>Text:</span><input id="nodeTextInput" type="text"></label>
  <!-- Retired: category/color metadata is replaced by mermaid classDef/class lines (see class-defs.ts).
  <label id="nodeTypeRow" class="inspector-text-row"><span>Category:</span><input id="nodeTypeInput" type="text" list="nodeTypeOptions"></label>
  <datalist id="nodeTypeOptions">
    <option value="static"></option>
    <option value="goal"></option>
  </datalist>
  <label id="nodeTypeColorRow" class="inspector-text-row"><span>Color:</span><input id="nodeTypeColorInput" type="color"></label>
  -->
  <div id="nodeClassRow" class="inspector-text-row">
    <span>Class:</span>
    <div id="classPicker">
      <button type="button" id="classPickerBtn"><span id="classPickerSwatch" class="class-swatch"></span><span id="classPickerLabel"></span></button>
      <div id="classPickerList" hidden></div>
    </div>
  </div>
  <div id="nodeInspectorActions" class="inspector-grid"></div>
  <div id="nodeInspectorControls" class="inspector-grid">
    <button id="nodeInspectorDismissBtn" class="span-2">Cancel</button>
    <label id="destinationRow" class="inspector-destination-row span-2"><span>Destination:</span><select id="destinationSelect"></select></label>
  </div>
  <div id="nodeInspectorRemovalPreview" class="inspector-grid" hidden>
    <button id="nextRemovalPathBtn">Next replacement path</button>
    <button id="confirmRemoveQuestionBtn">Confirm removal</button>
    <button id="cancelRemoveQuestionBtn" class="span-2">Cancel removal</button>
  </div>
</aside>
</template>`;

export function insertInspector(parent: Element) {
    const style = document.createElement("style");
    style.textContent = inspectorStyle;
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", inspectorMarkup);
}

export function insertInspectorRetiredTemplate(parent: Element) {
    parent.insertAdjacentHTML("beforeend", inspectorRetiredTemplateMarkup);
}
