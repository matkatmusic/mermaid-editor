import { getInspectorAlignRowStyle, getInspectorButtonIconsStyle, getInspectorButtonsRowStyle, getInspectorClassPickerStyle, getInspectorDestinationStyle, getInspectorGridStyle } from "./inspectorSingleNodeControlsStyle.ts";

export function getInspectorSingleNodeStyle(): string {
    const styleSections = [
        getInspectorBoxStyle(), getInspectorNotesColumnsStyle(), getInspectorKindRowStyle(),
        getInspectorNameRowStyle(), getInspectorBottomRowStyle(), getInspectorAlignRowStyle(),
        getInspectorGridStyle(), getInspectorButtonsRowStyle(), getInspectorButtonIconsStyle(),
        getInspectorDestinationStyle(), getInspectorClassPickerStyle(),
    ];
    return styleSections.join("\n");
}

function getInspectorBoxStyle(): string {
    return `  #nodeActions[inert], #nodeInspector [inert] { opacity: 0.5; }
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
  #nodeInspector .inspector-text-row { margin-bottom: 0; }`;
}

function getInspectorNotesColumnsStyle(): string {
    return `  /* Retired by task 68: Notes no longer sits beside the Node Name box.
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
  #nodeNotesRow[hidden] { display: none; }`;
}

function getInspectorKindRowStyle(): string {
    return `  .inspector-hint { margin-top: 2px; font-size: 10px; line-height: 12px; color: var(--text-quiet); text-align: right; }
  /* #nodeKindRow { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 13px; } */
  #nodeKindRow { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
  #nodeKindRow[hidden], #nodeClassRow[hidden], #nodeLevelRow[hidden], #destinationRow[hidden], #walkBackBtn[hidden] { display: none !important; }
  #nodeKindRow label { display: flex; align-items: center; gap: 4px; }
  #nodeKindRow input[type="checkbox"] { width: 16px; height: 16px; margin: 0; }
  /*
    The decision shape switch: a native checkbox drawn as a slider; knob left = hexagon, knob right = diamond.
  */
  #decisionShapeRow[hidden] { display: none; }
  #nodeKindRow #decisionShapeSwitch { appearance: none; width: 34px; height: 18px; border-radius: 9px; background: var(--border-input); position: relative; cursor: pointer; }
  #decisionShapeSwitch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--bg); transition: left 0.15s; }
  #decisionShapeSwitch:checked::after { left: 18px; }`;
}

function getInspectorNameRowStyle(): string {
    return `  #decisionShapeSwitch:focus-visible { outline: 2px solid var(--select-stroke); outline-offset: 2px; }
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
  /* #inspectorBottomRow #nodeInspectorActions { flex: 1 0 100%; min-width: 0; } */`;
}

function getInspectorBottomRowStyle(): string {
    return `  /* #inspectorBottomRow #nodeInspectorButtonsRow:not([hidden]) { flex: 1 0 100%; min-width: 0; display: flex; flex-wrap: wrap; gap: 8px; } */
  #inspectorBottomRow #nodeInspectorButtonsRow:not([hidden]) { flex: 1 0 100%; min-width: 0; display: flex; flex-wrap: nowrap; gap: 8px; }
  #inspectorBottomRow #nodeInspectorActions:not([hidden]) { display: contents; }
  #inspectorBottomRow .span-2, #nodeInspectorDismissBtn { margin: 0; }
  #nodeInspectorDismissBtn { display: none !important; }
  #inspectorBottomRow { flex-wrap: wrap; }
  #inspectorBottomRow #nodeInspectorControls:not([hidden]) { display: contents; }
  #inspectorBottomRow #nodeClassRow { flex: 1 1 240px; min-width: 0; }
  #inspectorBottomRow #nodeLevelRow { flex: none; }
  #nodeLevelRow[hidden] { display: none; }
  #nodeLevelSelect { padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; background: var(--bg); color: var(--text); font: inherit; }`;
}
