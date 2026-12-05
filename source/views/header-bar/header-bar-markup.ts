import { getPlatformKeyText } from "../../model/key-names.ts";
import { DEFAULT_DRAWER_FONT_SIZE_PX, DEFAULT_INSPECTOR_FONT_SIZE_PX } from "../../model/editor-types.ts";
import { getHeaderBarStyle } from "./header-bar-style.ts";
import { buildKeyTableRows } from "./header-bar-key-table-rows.ts";
import { buildFontSizeOptions } from "./header-bar-font-size-options.ts";

function getFileMenuOpeningMarkup(): string {
    return `<div id="header">
  <details id="fileMenu">
    <summary>File</summary>
    <div id="fileMenuItems">
      <button id="newBtn">New</button>
      <button id="saveBtn">Save</button>
      <button id="openFileBtn">Open file...</button>
      <button id="resetBtn">Reset</button>
      <button id="classesMenuBtn">Classes...</button>`;
}

function getFileMenuClosingMarkup(): string {
    return `      <!-- <details id="diagramsMenu">
        <summary>Diagrams</summary>
        <select id="diagramSelect">
          <option value="" disabled selected>Diagrams</option>
        </select>
      </details> -->
    </div>
    <input type="file" id="openFileInput" accept=".mmd,text/plain" style="display:none">
  </details>`;
}

function getSearchControlsMarkup(): string {
    return `  <div id="searchControls" role="search">
    <span id="searchBox">
      <input id="searchInput" type="text" placeholder="Search nodes" aria-label="Search nodes by name or text" autocomplete="off">
      <button id="searchClearBtn" type="button" aria-label="Clear search" hidden>&times;</button>
    </span>
    <button id="searchPreviousBtn" type="button" aria-label="Previous search result" hidden>&lsaquo;</button>
    <button id="searchNextBtn" type="button" aria-label="Next search result" hidden>&rsaquo;</button>
    <span id="searchCounter" aria-live="polite" hidden>0 / 0</span>
  </div>`;
}

function getEditorHistoryMarkup(): string {
    return `  <!-- <label><input type="checkbox" id="darkModeToggle" checked> Dark mode</label> -->
  <!-- <button id="lightDarkModeBtn" type="button" title="Dark/Light">dark</button> -->
  <!-- <button id="phoneViewBtn" type="button" title="Show/hide phone view" aria-pressed="true">Phone</button> -->
  <!-- <button id="editorUndoBtn" aria-label="Undo edit">&#8630;</button> -->
  <!-- <button id="editorRedoBtn" aria-label="Redo edit">&#8631;</button> -->
  <div id="editorHistoryControls">
    <button id="editorUndoBtn" type="button" aria-label="Undo edit" title="Undo" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button>
    <button id="editorRedoBtn" type="button" aria-label="Redo edit" title="Redo" disabled><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg></button>
  </div>`;
}

function getDecisionControlsMarkup(): string {
    return `  <span>Decisions:</span>
  <!-- <button id="previousDecisionBtn" aria-label="Previous decision" title="Previous decision">&larr;</button> -->
  <!-- <button id="nextDecisionBtn" aria-label="Next decision" title="Next decision">&rarr;</button> -->
  <div id="decisionArrowControls">
    <button id="previousDecisionBtn" type="button" aria-label="Previous decision" title="Previous decision">&larr;</button>
    <button id="nextDecisionBtn" type="button" aria-label="Next decision" title="Next decision">&rarr;</button>
  </div>
  <span id="decisionCounter" aria-live="polite">0 / 0</span>
  <button id="walkBackBtn" type="button" title="Walk back: select the node that comes before this node. If more than one node comes before it, a list asks which one." disabled>Walk back</button>`;
}

function getDisabledZoomControlsMarkup(): string {
    return `  <!-- <div id="mainZoomControls" role="group" aria-label="Main diagram zoom"> -->
    <!-- <span>Zoom:</span> -->
    <!-- <button id="zoomInBtn" type="button" aria-label="Zoom main diagram in">+</button> -->
    <!-- <button id="zoomOutBtn" type="button" aria-label="Zoom main diagram out">−</button> -->
    <!-- <button id="zoomResetBtn" type="button" aria-label="Reset main diagram zoom to 100%">100%</button> -->
    <!-- <output id="zoomLevel" aria-live="polite">100%</output> -->
  <!-- </div> -->`;
}

function getZoomGroupMarkup(): string {
    return `  <div id="zoomGroup">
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
  </div>`;
}

function getDisabledViewOptionsMarkup(): string {
    return `  <!-- <label><input type="checkbox" id="functionsOnlyToggle"> Functions only</label> -->
  <!-- <button id="copyIdOnSelectBtn" type="button" aria-pressed="true">Copy ID on select</button> -->
  <!-- <label><input type="checkbox" id="copyIdOnSelectToggle" checked> Copy ID on select</label> -->
  <!-- <button id="exportAllPathsBtn" type="button">Export all paths</button> -->`;
}

function getViewOptionsMenuMarkup(): string {
    return `  <details id="viewOptionsMenu">
    <summary id="viewOptionsBtn">Options</summary>
    <div id="viewOptionsMenuItems">
      <label><input type="checkbox" id="functionsOnlyToggle"> Functions only</label>
      <!-- <label><input type="checkbox" id="copyIdOnSelectToggle" checked> Copy ID on select</label> -->
      <button id="exportAllPathsBtn" type="button">Export all paths</button>
      <label>Drawer font size <select id="drawerFontSizeSelect">${buildFontSizeOptions(DEFAULT_DRAWER_FONT_SIZE_PX)}</select></label>
      <label>Inspector font size <select id="inspectorFontSizeSelect">${buildFontSizeOptions(DEFAULT_INSPECTOR_FONT_SIZE_PX)}</select></label>
    </div>
  </details>
  <!-- <button id="onePathViewBtn" type="button" aria-pressed="false">One path view</button> -->`;
}

function getFilteredRouteViewMarkup(): string {
    return `  <select id="filteredRouteViewSelect" aria-label="View">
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
  </span>`;
}

function getDownstreamViewAndKeysMarkup(): string {
    return `  <!-- <button id="downstreamViewBtn" type="button" aria-pressed="false">Downstream</button> -->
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
  </details>`;
}

function getFileNameAndModeButtonsMarkup(): string {
    return `  <span id="currentFileName"></span>
  <button type="button" id="copyFilePathBtn" title="Copy the full file path" aria-label="Copy the full file path" hidden>📋</button>
  <button id="phoneViewBtn" type="button" title="Show/hide phone view" aria-pressed="true">Phone</button>
  <button id="lightDarkModeBtn" type="button" title="Dark/Light">dark</button>
  <div id="status"></div>
</div>`;
}

function getKeyHintRowOpeningMarkup(): string {
    return `<div id="keyHintRow">
  <!-- One color for each item:
  <span>Click node: Show in Single Node inspector</span>
  <span>\${getPlatformKeyText('Cmd-click')}: add Node to selected blocks list</span>
  <span>Delete: Connect Parent To Child and Delete Node</span>
  <span>\${getPlatformKeyText('Cmd Delete')}: Disconnect Child and Delete Node</span>
  -->
  <span><span class="hint-key">Click node:</span> <span>Show in Single Node inspector</span></span>
  <span><span class="hint-key">${getPlatformKeyText('Cmd-click')}:</span> <span>add Node to selected blocks list</span></span>`;
}

function getKeyHintRowClosingMarkup(): string {
    return `  <!--
    Shift-click linking is off: <span id="linkNodesHint" hidden>Shift-Click: link the two Nodes</span>
  -->
  <span><span class="hint-key">Delete:</span> <span>Connect Parent To Child and Delete Node</span></span>
  <span><span class="hint-key">${getPlatformKeyText('Cmd Delete')}:</span> <span>Disconnect Child and Delete Node</span></span>
</div>`;
}

export function getHeaderBarMarkup(): string {
    const sections = [
        getFileMenuOpeningMarkup(), getFileMenuClosingMarkup(), getSearchControlsMarkup(), getEditorHistoryMarkup(),
        getDecisionControlsMarkup(), getDisabledZoomControlsMarkup(), getZoomGroupMarkup(), getDisabledViewOptionsMarkup(),
        getViewOptionsMenuMarkup(), getFilteredRouteViewMarkup(), getDownstreamViewAndKeysMarkup(),
        getFileNameAndModeButtonsMarkup(), getKeyHintRowOpeningMarkup(), getKeyHintRowClosingMarkup(),
    ];
    return sections.join("\n");
}

export function insertHeaderBar(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getHeaderBarStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", getHeaderBarMarkup());
}
