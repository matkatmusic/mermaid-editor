import { getPlatformKeyText } from "../../model/keyNames.ts";
import { DEFAULT_DRAWER_FONT_SIZE_PX, DEFAULT_INSPECTOR_FONT_SIZE_PX } from "../../model/editor-types.ts";
import { buildKeyTableRows } from "./headerBarKeyTableRows.ts";
import { buildFontSizeOptions } from "./headerBarFontSizeOptions.ts";

export function getDisabledViewOptionsMarkup(): string {
    return `  <!-- <label><input type="checkbox" id="functionsOnlyToggle"> Functions only</label> -->
  <!-- <button id="copyIdOnSelectBtn" type="button" aria-pressed="true">Copy ID on select</button> -->
  <!-- <label><input type="checkbox" id="copyIdOnSelectToggle" checked> Copy ID on select</label> -->
  <!-- <button id="exportAllPathsBtn" type="button">Export all paths</button> -->`;
}

export function getViewOptionsMenuMarkup(): string {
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

export function getFilteredRouteViewMarkup(): string {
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

export function getDownstreamViewAndKeysMarkup(): string {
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

export function getFileNameAndModeButtonsMarkup(): string {
    return `  <span id="currentFileName"></span>
  <button type="button" id="copyFilePathBtn" title="Copy the full file path" aria-label="Copy the full file path" hidden>📋</button>
  <button id="phoneViewBtn" type="button" title="Show/hide phone view" aria-pressed="true">Phone</button>
  <button id="lightDarkModeBtn" type="button" title="Dark/Light">dark</button>
  <div id="status"></div>
</div>`;
}

export function getKeyHintRowOpeningMarkup(): string {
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

export function getKeyHintRowClosingMarkup(): string {
    return `  <!--
    Shift-click linking is off: <span id="linkNodesHint" hidden>Shift-Click: link the two Nodes</span>
  -->
  <span><span class="hint-key">Delete:</span> <span>Connect Parent To Child and Delete Node</span></span>
  <span><span class="hint-key">${getPlatformKeyText('Cmd Delete')}:</span> <span>Disconnect Child and Delete Node</span></span>
</div>`;
}
