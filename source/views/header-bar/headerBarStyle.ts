function getHeaderRowStyle(): string {
    return `  /* #header { display: flex; gap: 8px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); } */
  /*
    The toolbar wraps to a second line instead of making the page wider than the window.
  */
  /* #header { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); } */
  /* #header { position: relative; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 4px 12px; border-bottom: 1px solid var(--line); font-size: 11px; white-space: nowrap; } */
  #header { position: relative; display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 4px 8px; border-bottom: 1px solid var(--line); font-size: 11px; white-space: nowrap; }
  /* #header button, #header select { padding: 6px 10px; } */
  #header button, #header select, #header input { font-size: 11px; }
  #header button, #header select { padding: 3px 8px; }`;
}

function getFileMenuStyle(): string {
    return `  /*
    The emoji is taller than the header text; without this the header grows by 1 px.
  */
  #header #copyFilePathBtn { line-height: 1; }
  #header input[type="checkbox"] { margin: 0 4px 0 0; vertical-align: middle; }
  /* #copyIdOnSelectBtn[aria-pressed="true"] { background: var(--select-stroke); border-color: var(--select-stroke); color: var(--bg); } */
  #fileMenu { position: relative; }
  /* #fileMenu > summary { cursor: pointer; padding: 6px 10px; list-style: none; } */
  #fileMenu > summary { cursor: pointer; padding: 3px 8px; list-style: none; }
  #fileMenu[open] > #fileMenuItems { position: absolute; top: 100%; left: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 4px; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }`;
}

function getZoomControlsStyle(): string {
    return `  /* #mainZoomControls { display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; } */
  /* #mainZoomControls { position: relative; border-radius: 10px; background: var(--bg-light); } */
  #mainZoomControls { position: relative; }
  #zoomGroup { display: inline-flex; align-items: center; border-radius: 10px; background: var(--bg-light); }
  #header #minimapBtn { display: inline-flex; padding: 3px 6px; border: none; border-radius: 10px; background: none; color: var(--text); cursor: pointer; }
  #header #minimapBtn[aria-pressed="true"] { background: var(--line); }
  /* #zoomLevel { cursor: pointer; padding: 6px 12px; list-style: none; } */
  #zoomLevel { cursor: pointer; padding: 3px 8px; list-style: none; }
  #mainZoomControls[open] > #zoomMenuItems { position: absolute; top: 100%; left: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 4px; white-space: nowrap; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }`;
}

function getSearchControlsStyle(): string {
    return `  #searchControls { display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; }
  #searchBox { position: relative; display: inline-flex; align-items: center; }
  /* #searchInput { padding: 6px 28px 6px 8px; } */
  /*
    A narrow search box leaves room for a long path number in the one path view.
  */
  #searchInput { width: 90px; padding: 3px 24px 3px 6px; }
  /* #header #searchClearBtn { position: absolute; right: 2px; padding: 0 6px; border: none; background: none; cursor: pointer; font-size: 16px; line-height: 1; } */
  #header #searchClearBtn { position: absolute; right: 2px; padding: 0 6px; border: none; background: none; cursor: pointer; font-size: 14px; line-height: 1; }
  #zoomLevel { min-width: 4ch; text-align: right; font-variant-numeric: tabular-nums; }`;
}

function getHistoryControlsStyle(): string {
    return `  /* #editorHistoryControls { display: inline-flex; padding: 0 4px; border-radius: 10px; background: var(--bg-light); } */
  /* #header #editorHistoryControls button { display: inline-flex; border: none; background: none; color: var(--text); cursor: pointer; } */
  /* #header #editorHistoryControls button:disabled { opacity: 0.35; cursor: default; } */
  #editorHistoryControls, #decisionArrowControls { display: inline-flex; padding: 0 4px; border-radius: 10px; background: var(--bg-light); }
  #header #editorHistoryControls button, #header #decisionArrowControls button { display: inline-flex; border: none; background: none; color: var(--text); cursor: pointer; }
  #header #editorHistoryControls button:disabled, #header #decisionArrowControls button:disabled { opacity: 0.35; cursor: default; }
  /* #header #lightDarkModeBtn { margin-left: auto; } */
  #header #phoneViewBtn { margin-left: auto; }
  #header #editorHistoryControls svg { width: 14px; height: 14px; }`;
}

function getViewAndKeysMenuStyle(): string {
    return `  /*
    The closed view menu cuts long names short; the open list shows them all.
  */
  /* #header #pathViewSelect { max-width: 165px; } */
  #viewOptionsMenu { position: relative; border-radius: 10px; background: var(--bg-light); }
  #viewOptionsBtn { cursor: pointer; padding: 3px 8px; list-style: none; }
  #viewOptionsMenu[open] > #viewOptionsMenuItems { position: absolute; top: 100%; left: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 4px; white-space: nowrap; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }
  #keysMenu { position: relative; border-radius: 10px; background: var(--bg-light); }
  #keysBtn { cursor: pointer; padding: 3px 8px; list-style: none; }
  #keysPopup { position: absolute; top: 100%; right: 0; z-index: 30; max-height: calc(100vh - 60px); overflow: auto; padding: 6px 10px; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }`;
}

function getKeysPopupStatusAndHintStyle(): string {
    return `  /* #keysPopup th { text-align: left; padding: 6px 0 2px; } */
  #keysPopup th { text-align: left; padding: 6px 0 2px; font-size: calc(1em + 2px); }
  #keysPopup td { padding: 1px 0; }
  /* #keysPopup td:first-child { padding-right: 16px; font-weight: bold; } */
  #keysPopup td:first-child { padding-right: 16px; font-weight: bold; font-family: monospace; }
  /* #status { font-size: 12px; color: var(--text-quiet); padding: 0 12px; } */
  /*
    A popup below the header takes no room in the header row.
  */
  #status { position: absolute; top: calc(100% + 4px); right: 12px; z-index: 40; max-width: 80vw; padding: 4px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-card); color: var(--text); font-size: 12px; white-space: normal; overflow-wrap: anywhere; pointer-events: none; }
  #status:empty { display: none; }
  #keyHintRow { flex: none; display: flex; gap: 20px; overflow: hidden; white-space: nowrap; padding: 2px 8px; font-size: 11px; border-bottom: 1px solid var(--line); }
  #keyHintRow .hint-key { color: var(--select-stroke); }`;
}

export function getHeaderBarStyle(): string {
    const styleSections = [
        getHeaderRowStyle(),
        getFileMenuStyle(),
        getZoomControlsStyle(),
        getSearchControlsStyle(),
        getHistoryControlsStyle(),
        getViewAndKeysMenuStyle(),
        getKeysPopupStatusAndHintStyle(),
    ];
    return styleSections.join("\n");
}
