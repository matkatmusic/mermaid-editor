function getMultiNodeInspectorLayoutStyle(): string {
    return `  #multiNodeInspector { position: absolute; inset: 0; box-sizing: border-box; display: flex; gap: 8px; padding: 8px; }
  #multiNodeInspector[hidden] { display: none; }
  #nodeInspector.multi > :not(#multiNodeInspector, #nodeInspectorResizeHandle) { visibility: hidden; }
  #multiNodeIdList { flex: 0 0 40%; min-width: 0; box-sizing: border-box; resize: none; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; }
  /* #multiNodeActions { flex: 1 1 0; min-width: 0; overflow: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; } */
  /*
    No overflow rule: the list of the class picker reaches above this box.
  */
  #multiNodeActions { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .multi-node-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  #multiDecisionShapeRow { display: flex; align-items: center; gap: 4px; }
  #multiDecisionShapeRow[hidden], #multiNodeClassRow[hidden], #multiNodeButtons button[hidden] { display: none; }`;
}

function getMultiDecisionShapeSwitchStyle(): string {
    return `  #multiDecisionShapeSwitch { appearance: none; width: 34px; height: 18px; margin: 0; border-radius: 9px; background: var(--border-input); position: relative; cursor: pointer; }
  #multiDecisionShapeSwitch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--bg); transition: left 0.15s; }
  #multiDecisionShapeSwitch:checked::after { left: 18px; }
  /*
    The knob lies in the middle for decisions with different shapes.
  */
  #multiDecisionShapeSwitch:indeterminate::after { left: 10px; }
  #multiDecisionShapeSwitch:focus-visible { outline: 2px solid var(--select-stroke); outline-offset: 2px; }
  #multiClassPicker { position: relative; flex: 1; min-width: 0; }
  #multiClassPickerBtn { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 30px; box-sizing: border-box; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; background: var(--bg); color: var(--text); font: inherit; cursor: pointer; }
  #multiClassPickerList { position: absolute; bottom: 100%; left: 0; min-width: 100%; width: max-content; z-index: 25; display: flex; flex-direction: column; overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 4px; }
  #multiClassPickerList[hidden] { display: none; }`;
}

function getMultiNodeButtonStyle(): string {
    return `  #multiNodeButtons button { display: flex; align-items: center; justify-content: center; width: 66px; height: 54px; padding: 2px; border: 1px solid var(--line); border-radius: 4px; background: #efefef; }
  #multiNodeButtons button:disabled svg { opacity: 0.35; }
  .button-divider { flex: none; align-self: stretch; width: 1px; background: var(--line); }
  #multiNodeButtons:not(:has(#multiSwapBtn:not([hidden]), #multiLinkBtn:not([hidden]), #multiDetachBtn:not([hidden]), #multiMergeBtn:not([hidden]))) #multiArrowDivider { display: none; }
  /* #multiNodeButtons svg { width: 100%; height: 100%; fill: none; stroke: #000; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; } */
  #multiNodeButtons svg { width: 48px; height: 40px; fill: none; stroke: #000; }
  #multiNodeButtons svg .new { stroke: #2e8b3a; stroke-dasharray: 3 2; }
  #multiNodeButtons svg .dashed { stroke-dasharray: 3 2; }
  #multiNodeButtons svg .joined { stroke: #2e8b3a; }`;
}

function getMultiNodeSvgColorStyle(): string {
    return `  /* Line widths now come from the rules below, in screen px:
  #multiNodeButtons svg .selected { stroke: #1565c0; stroke-width: 2.5; }
  #multiNodeButtons svg .cross { stroke: #d50000; stroke-width: 2.5; }
  #multiNodeButtons svg .plus { stroke: #2e8b3a; stroke-width: 2.5; }
  #multiNodeButtons svg text { fill: #000; stroke: none; font: bold 8px system-ui, sans-serif; text-anchor: middle; }
  */
  #multiNodeButtons svg .selected { stroke: #1565c0; }
  #multiNodeButtons svg .removed { stroke: #d50000; }
  #multiNodeButtons svg .cross { stroke: #d50000; }
  #multiNodeButtons svg .plus { stroke: #2e8b3a; }`;
}

function getMultiNodeSvgLineStyle(): string {
    return `  #multiNodeButtons svg text { fill: #000; stroke: none; font: 9px system-ui, sans-serif; text-anchor: middle; }
  /*
    Thin even lines in screen px; only the selected block has a 2 px outline.
  */
  :is(#nodeInspectorButtonsRow, #multiNodeButtons, .align-button-row) svg * { stroke-width: 1px; vector-effect: non-scaling-stroke; stroke-linecap: round; stroke-linejoin: round; }
  :is(#nodeInspectorButtonsRow, #multiNodeButtons) svg :is(rect.selected, .decision.selected, rect.target) { stroke-width: 2px; }`;
}

export function getInspectorMultiNodeStyle(): string {
    const styleParts = [
        getMultiNodeInspectorLayoutStyle(),
        getMultiDecisionShapeSwitchStyle(),
        getMultiNodeButtonStyle(),
        getMultiNodeSvgColorStyle(),
        getMultiNodeSvgLineStyle(),
    ];
    return styleParts.join("\n");
}
