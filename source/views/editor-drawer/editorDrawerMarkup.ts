export function getEditorDrawerStyle(): string {
    return [getEditorDrawerLayoutStyle(), getEditorDrawerCodeStyle(), getEditorDrawerPanelStyle()].join("\n");
}

function getEditorDrawerLayoutStyle(): string {
    return `  #drawer { display: flex; height: 100%; border-right: 1px solid var(--line); }
  #drawer.closed { border-right: none; }
  #editor { display: flex; flex-direction: column; width: 320px; height: 100%; }
  #codeRow { display: flex; flex: 1; min-height: 0; }
  /* #sourceGutter { flex: none; width: 44px; overflow: hidden; box-sizing: border-box; background: var(--bg-light); color: var(--text-quiet); border-right: 1px solid var(--line); font-family: monospace; font-size: 14px; user-select: none; } */
  /* #sourceGutter div { position: relative; } */
  /* #sourceGutter span { position: absolute; right: 6px; } */
  /* #code { flex: 1; min-width: 0; box-sizing: border-box; padding: 12px; font-family: monospace; font-size: 14px; border: none; resize: none; background-attachment: local; background-repeat: no-repeat; } */
  #code { flex: 1; min-width: 0; min-height: 0; }
  /* #code > .cm-editor { height: 100%; background: var(--bg); color: var(--text); font-size: 14px; } */
  /* #code > .cm-editor { height: 100%; background: var(--bg); color: var(--text); font-size: 12px; } */
  #code > .cm-editor { height: 100%; background: var(--bg); color: var(--text); font-size: var(--drawer-font-size, 12px); }`;
}

function getEditorDrawerCodeStyle(): string {
    return `  #code .cm-scroller { overflow: auto; font-family: monospace; }
  #code .cm-gutters { background: var(--bg-light); color: var(--text-quiet); border-right: 1px solid var(--line); }
  #code .cm-activeLineGutter { background: var(--line-soft); }
  #code .cm-lineNumbers .cm-gutterElement[title]:hover { text-decoration: underline; cursor: pointer; }
  #code .cm-activeLine { background: transparent; }
  #code .cm-cursor { border-left-color: var(--text); }
  #code .cm-selectionBackground, #code .cm-focused .cm-selectionBackground { background: var(--line-soft); }
  #code .cm-selectedNodeLine { background: color-mix(in srgb, var(--select-stroke) 25%, transparent); }
  #code .cm-panels { background: var(--bg-light); color: var(--text); border-color: var(--line); }
  #code .cm-textfield { background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 4px; }
  #code .cm-panel.cm-search button { width: auto; font-size: 13px; padding: 2px 8px; background: var(--bg-light); background-image: none; color: var(--text); border: 1px solid var(--line); border-radius: 4px; }
  #code .cm-panel.cm-search button[name=close] { background: transparent; border: none; color: var(--text); font-size: 18px; }`;
}

function getEditorDrawerPanelStyle(): string {
    return `  /* #drawer.closed #code { display: none; } */
  #drawer.closed #editor { display: none; }
  #errorLog { display: none; }
  #errorLog.open { display: block; height: 25%; overflow: auto; margin: 0; padding: 8px 12px; box-sizing: border-box; border-top: 1px solid var(--line); color: var(--error); white-space: pre-wrap; font: 12px/1.4 monospace; }
  #drawerToggle { width: 24px; border: none; border-left: 1px solid var(--line); background: var(--bg-light); cursor: pointer; }
  #drawer.closed #drawerToggle { border-left: none; }`;
}

export function getEditorDrawerMarkup(): string {
    return `    <div id="drawer" class="closed">
      <div id="editor">
        <div id="codeRow">
          <!-- <div id="sourceGutter" aria-hidden="true"></div> -->
          <!-- <textarea id="code">: the source editor (source-editor.ts) fills this element -->
          <div id="code">flowchart TD
  B_NEW[New idea]</div>
        </div>
        <pre id="errorLog"></pre>
      </div>
      <button id="drawerToggle" title="Show/hide editor">&#9776;</button>
    </div>`;
}

export function insertEditorDrawer(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getEditorDrawerStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", getEditorDrawerMarkup());
}
