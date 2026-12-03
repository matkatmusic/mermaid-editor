import { KEY_GROUPS } from "./key-list.ts";
import { getPlatformKeyText } from "../../model/key-names.ts";
import { DEFAULT_DRAWER_FONT_SIZE_PX, DEFAULT_INSPECTOR_FONT_SIZE_PX } from "../../model/editor-types.ts";

export const headerBarStyle = `  /* #header { display: flex; gap: 8px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); } */
  /* The toolbar wraps to a second line instead of making the page wider than the window. */
  /* #header { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); } */
  /* #header { position: relative; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 4px 12px; border-bottom: 1px solid var(--line); font-size: 11px; white-space: nowrap; } */
  #header { position: relative; display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 4px 8px; border-bottom: 1px solid var(--line); font-size: 11px; white-space: nowrap; }
  /* #header button, #header select { padding: 6px 10px; } */
  #header button, #header select, #header input { font-size: 11px; }
  #header button, #header select { padding: 3px 8px; }
  /* The emoji is taller than the header text; without this the header grows by 1 px. */
  #header #copyFilePathBtn { line-height: 1; }
  #header input[type="checkbox"] { margin: 0 4px 0 0; vertical-align: middle; }
  /* #copyIdOnSelectBtn[aria-pressed="true"] { background: var(--select-stroke); border-color: var(--select-stroke); color: var(--bg); } */
  #fileMenu { position: relative; }
  /* #fileMenu > summary { cursor: pointer; padding: 6px 10px; list-style: none; } */
  #fileMenu > summary { cursor: pointer; padding: 3px 8px; list-style: none; }
  #fileMenu[open] > #fileMenuItems { position: absolute; top: 100%; left: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 4px; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }
  /* #mainZoomControls { display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; } */
  /* #mainZoomControls { position: relative; border-radius: 10px; background: var(--bg-light); } */
  #mainZoomControls { position: relative; }
  #zoomGroup { display: inline-flex; align-items: center; border-radius: 10px; background: var(--bg-light); }
  #header #minimapBtn { display: inline-flex; padding: 3px 6px; border: none; border-radius: 10px; background: none; color: var(--text); cursor: pointer; }
  #header #minimapBtn[aria-pressed="true"] { background: var(--line); }
  /* #zoomLevel { cursor: pointer; padding: 6px 12px; list-style: none; } */
  #zoomLevel { cursor: pointer; padding: 3px 8px; list-style: none; }
  #mainZoomControls[open] > #zoomMenuItems { position: absolute; top: 100%; left: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 4px; white-space: nowrap; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }
  #searchControls { display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; }
  #searchBox { position: relative; display: inline-flex; align-items: center; }
  /* #searchInput { padding: 6px 28px 6px 8px; } */
  /* A narrow search box leaves room for a long path number in the one path view. */
  #searchInput { width: 90px; padding: 3px 24px 3px 6px; }
  /* #header #searchClearBtn { position: absolute; right: 2px; padding: 0 6px; border: none; background: none; cursor: pointer; font-size: 16px; line-height: 1; } */
  #header #searchClearBtn { position: absolute; right: 2px; padding: 0 6px; border: none; background: none; cursor: pointer; font-size: 14px; line-height: 1; }
  #zoomLevel { min-width: 4ch; text-align: right; font-variant-numeric: tabular-nums; }
  /* #editorHistoryControls { display: inline-flex; padding: 0 4px; border-radius: 10px; background: var(--bg-light); } */
  /* #header #editorHistoryControls button { display: inline-flex; border: none; background: none; color: var(--text); cursor: pointer; } */
  /* #header #editorHistoryControls button:disabled { opacity: 0.35; cursor: default; } */
  #editorHistoryControls, #decisionArrowControls { display: inline-flex; padding: 0 4px; border-radius: 10px; background: var(--bg-light); }
  #header #editorHistoryControls button, #header #decisionArrowControls button { display: inline-flex; border: none; background: none; color: var(--text); cursor: pointer; }
  #header #editorHistoryControls button:disabled, #header #decisionArrowControls button:disabled { opacity: 0.35; cursor: default; }
  /* #header #lightDarkModeBtn { margin-left: auto; } */
  #header #phoneViewBtn { margin-left: auto; }
  #header #editorHistoryControls svg { width: 14px; height: 14px; }
  /* The closed view menu cuts its longest name short, so the header stays on one line; the open list shows it all. */
  /* #header #pathViewSelect { max-width: 165px; } */
  #viewOptionsMenu { position: relative; border-radius: 10px; background: var(--bg-light); }
  #viewOptionsBtn { cursor: pointer; padding: 3px 8px; list-style: none; }
  #viewOptionsMenu[open] > #viewOptionsMenuItems { position: absolute; top: 100%; left: 0; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 4px; white-space: nowrap; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }
  #keysMenu { position: relative; border-radius: 10px; background: var(--bg-light); }
  #keysBtn { cursor: pointer; padding: 3px 8px; list-style: none; }
  #keysPopup { position: absolute; top: 100%; right: 0; z-index: 30; max-height: calc(100vh - 60px); overflow: auto; padding: 6px 10px; background: var(--bg); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }
  /* #keysPopup th { text-align: left; padding: 6px 0 2px; } */
  #keysPopup th { text-align: left; padding: 6px 0 2px; font-size: calc(1em + 2px); }
  #keysPopup td { padding: 1px 0; }
  /* #keysPopup td:first-child { padding-right: 16px; font-weight: bold; } */
  #keysPopup td:first-child { padding-right: 16px; font-weight: bold; font-family: monospace; }
  /* #status { font-size: 12px; color: var(--text-quiet); padding: 0 12px; } */
  /* A popup below the header: a message takes no room in the header row and does not move the diagram. */
  #status { position: absolute; top: calc(100% + 4px); right: 12px; z-index: 40; max-width: 80vw; padding: 4px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg-card); color: var(--text); font-size: 12px; white-space: normal; overflow-wrap: anywhere; pointer-events: none; }
  #status:empty { display: none; }
  #keyHintRow { flex: none; display: flex; gap: 20px; overflow: hidden; white-space: nowrap; padding: 2px 8px; font-size: 11px; border-bottom: 1px solid var(--line); }
  #keyHintRow .hint-key { color: var(--select-stroke); }`;

// "<" is a key name in the list; "&" is not in any row.
function convertKeyTextToHtml(text: string) {
    return text.replaceAll('<', '&lt;');
}

function buildKeyTableRows() {
    let rows = '';
    for (const group of KEY_GROUPS) {
        rows += `<tr><th colspan="2">${convertKeyTextToHtml(group.title)}</th></tr>`;
        for (const [keys, action] of group.keys)
            // rows += `<tr><td>${convertKeyTextToHtml(keys)}</td><td>${convertKeyTextToHtml(action)}</td></tr>`;
            rows += `<tr><td>${convertKeyTextToHtml(getPlatformKeyText(keys))}</td><td>${convertKeyTextToHtml(action)}</td></tr>`;
    }
    return rows;
}

// From the font size of the header buttons to 5 px above the 13 px that the inspector labels first had.
const SMALLEST_FONT_SIZE_PX = 11;
const LARGEST_FONT_SIZE_PX = 18;

function buildFontSizeOptions(selectedSizePx: number) {
    let options = '';
    for (let sizePx = SMALLEST_FONT_SIZE_PX; sizePx <= LARGEST_FONT_SIZE_PX; sizePx += 1) {
        let selected = '';
        if (sizePx === selectedSizePx)
            selected = ' selected';
        options += `<option value="${sizePx}"${selected}>${sizePx}</option>`;
    }
    return options;
}

export const headerBarMarkup = `<div id="header">
  <details id="fileMenu">
    <summary>File</summary>
    <div id="fileMenuItems">
      <button id="newBtn">New</button>
      <button id="saveBtn">Save</button>
      <button id="openFileBtn">Open file...</button>
      <button id="resetBtn">Reset</button>
      <button id="classesMenuBtn">Classes...</button>
      <!-- <details id="diagramsMenu">
        <summary>Diagrams</summary>
        <select id="diagramSelect">
          <option value="" disabled selected>Diagrams</option>
        </select>
      </details> -->
    </div>
    <input type="file" id="openFileInput" accept=".mmd,text/plain" style="display:none">
  </details>
  <div id="searchControls" role="search">
    <span id="searchBox">
      <input id="searchInput" type="text" placeholder="Search nodes" aria-label="Search nodes by name or text" autocomplete="off">
      <button id="searchClearBtn" type="button" aria-label="Clear search" hidden>&times;</button>
    </span>
    <button id="searchPreviousBtn" type="button" aria-label="Previous search result" hidden>&lsaquo;</button>
    <button id="searchNextBtn" type="button" aria-label="Next search result" hidden>&rsaquo;</button>
    <span id="searchCounter" aria-live="polite" hidden>0 / 0</span>
  </div>
  <!-- <label><input type="checkbox" id="darkModeToggle" checked> Dark mode</label> -->
  <!-- <button id="lightDarkModeBtn" type="button" title="Dark/Light">dark</button> -->
  <!-- <button id="phoneViewBtn" type="button" title="Show/hide phone view" aria-pressed="true">Phone</button> -->
  <!-- <button id="editorUndoBtn" aria-label="Undo edit">&#8630;</button> -->
  <!-- <button id="editorRedoBtn" aria-label="Redo edit">&#8631;</button> -->
  <div id="editorHistoryControls">
    <button id="editorUndoBtn" type="button" aria-label="Undo edit" title="Undo" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button>
    <button id="editorRedoBtn" type="button" aria-label="Redo edit" title="Redo" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg></button>
  </div>
  <span>Decisions:</span>
  <!-- <button id="previousDecisionBtn" aria-label="Previous decision" title="Previous decision">&larr;</button> -->
  <!-- <button id="nextDecisionBtn" aria-label="Next decision" title="Next decision">&rarr;</button> -->
  <div id="decisionArrowControls">
    <button id="previousDecisionBtn" type="button" aria-label="Previous decision" title="Previous decision">&larr;</button>
    <button id="nextDecisionBtn" type="button" aria-label="Next decision" title="Next decision">&rarr;</button>
  </div>
  <span id="decisionCounter" aria-live="polite">0 / 0</span>
  <button id="walkBackBtn" type="button" title="Walk back: select the node that comes before this node. If more than one node comes before it, a list asks which one." disabled>Walk back</button>
  <!-- <div id="mainZoomControls" role="group" aria-label="Main diagram zoom"> -->
    <!-- <span>Zoom:</span> -->
    <!-- <button id="zoomInBtn" type="button" aria-label="Zoom main diagram in">+</button> -->
    <!-- <button id="zoomOutBtn" type="button" aria-label="Zoom main diagram out">−</button> -->
    <!-- <button id="zoomResetBtn" type="button" aria-label="Reset main diagram zoom to 100%">100%</button> -->
    <!-- <output id="zoomLevel" aria-live="polite">100%</output> -->
  <!-- </div> -->
  <div id="zoomGroup">
    <details id="mainZoomControls">
      <summary id="zoomLevel" title="Zoom" aria-live="polite">100%</summary>
      <div id="zoomMenuItems">
        <button id="zoomInBtn" type="button">Zoom in</button>
        <button id="zoomOutBtn" type="button">Zoom out</button>
        <button id="zoomToFitBtn" type="button">Zoom to fit</button>
        <button id="zoomResetBtn" type="button">Reset Zoom</button>
      </div>
    </details>
    <button id="minimapBtn" type="button" aria-label="Minimap" title="Minimap" aria-pressed="false"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15"/><path d="M15 6v15"/></svg></button>
  </div>
  <!-- <label><input type="checkbox" id="functionsOnlyToggle"> Functions only</label> -->
  <!-- <button id="copyIdOnSelectBtn" type="button" aria-pressed="true">Copy ID on select</button> -->
  <!-- <label><input type="checkbox" id="copyIdOnSelectToggle" checked> Copy ID on select</label> -->
  <!-- <button id="exportAllPathsBtn" type="button">Export all paths</button> -->
  <details id="viewOptionsMenu">
    <summary id="viewOptionsBtn">Options</summary>
    <div id="viewOptionsMenuItems">
      <label><input type="checkbox" id="functionsOnlyToggle"> Functions only</label>
      <!-- <label><input type="checkbox" id="copyIdOnSelectToggle" checked> Copy ID on select</label> -->
      <button id="exportAllPathsBtn" type="button">Export all paths</button>
      <label>Drawer font size <select id="drawerFontSizeSelect">${buildFontSizeOptions(DEFAULT_DRAWER_FONT_SIZE_PX)}</select></label>
      <label>Inspector font size <select id="inspectorFontSizeSelect">${buildFontSizeOptions(DEFAULT_INSPECTOR_FONT_SIZE_PX)}</select></label>
    </div>
  </details>
  <!-- <button id="onePathViewBtn" type="button" aria-pressed="false">One path view</button> -->
  <select id="filteredRouteViewSelect" aria-label="View">
    <option value="all">All paths (full diagram)</option>
    <option value="downstream">Downstream Only from clicked</option>
    <option value="onePath">One Path at a time (&lt; &gt; to cycle)</option>
  </select>
  <span id="filteredRouteViewControls" hidden>
    <button id="previousViewPathBtn" type="button" aria-label="Previous path">&lt;</button>
    <output id="viewPathLabel" aria-live="polite"></output>
    <button id="nextViewPathBtn" type="button" aria-label="Next path">&gt;</button>
    <button id="copyPathCommandBtn" type="button">Copy command</button>
    <!-- <button id="fullDiagramBtn" type="button">Show full diagram</button> -->
  </span>
  <!-- <button id="downstreamViewBtn" type="button" aria-pressed="false">Downstream</button> -->
  <span id="downstreamViewControls" hidden>
    <button id="backDownstreamViewBtn" type="button">Back</button>
    <button id="resetDownstreamViewBtn" type="button">Reset</button>
    <button id="copyDownstreamCommandBtn" type="button">Copy command</button>
  </span>
  <!-- <select id="diagramSelect">
    <option value="" disabled selected>Diagrams</option>
  </select> -->
  <details id="keysMenu">
    <summary id="keysBtn" title="Hotkeys and key commands">Keys</summary>
    <div id="keysPopup"><table>${buildKeyTableRows()}</table></div>
  </details>
  <span id="currentFileName"></span>
  <button type="button" id="copyFilePathBtn" title="Copy the full file path" aria-label="Copy the full file path" hidden>📋</button>
  <button id="phoneViewBtn" type="button" title="Show/hide phone view" aria-pressed="true">Phone</button>
  <button id="lightDarkModeBtn" type="button" title="Dark/Light">dark</button>
  <div id="status"></div>
</div>
<div id="keyHintRow">
  <!-- One color for each item:
  <span>Click node: Show in Single Node inspector</span>
  <span>\${getPlatformKeyText('Cmd-click')}: add Node to selected blocks list</span>
  <span>Delete: Connect Parent To Child and Delete Node</span>
  <span>\${getPlatformKeyText('Cmd Delete')}: Disconnect Child and Delete Node</span>
  -->
  <span><span class="hint-key">Click node:</span> <span>Show in Single Node inspector</span></span>
  <span><span class="hint-key">${getPlatformKeyText('Cmd-click')}:</span> <span>add Node to selected blocks list</span></span>
  <!-- Shift-click linking is off: <span id="linkNodesHint" hidden>Shift-Click: link the two Nodes</span> -->
  <span><span class="hint-key">Delete:</span> <span>Connect Parent To Child and Delete Node</span></span>
  <span><span class="hint-key">${getPlatformKeyText('Cmd Delete')}:</span> <span>Disconnect Child and Delete Node</span></span>
</div>`;

export function insertHeaderBar(parent: Element) {
    const style = document.createElement("style");
    style.textContent = headerBarStyle;
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", headerBarMarkup);
}
