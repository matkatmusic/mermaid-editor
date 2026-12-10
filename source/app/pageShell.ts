import { insertHeaderBar } from "../views/header-bar/headerBarMarkup.ts";
import { insertEditorDrawer } from "../views/editor-drawer/editorDrawerMarkup.ts";
import { insertNodeActionsBar } from "../views/node-actions-bar/nodeActionsBarMarkup.ts";
import { insertMainDiagram } from "../views/main-diagram/mainDiagramMarkup.ts";
import { insertInspector, insertInspectorRetiredTemplate } from "../views/inspector/inspectorMarkup.ts";
import { insertPhone } from "../views/phone/phoneMarkup.ts";
import { insertInspectorNotice } from "../views/inspector/inspectorNoticeMarkup.ts";
import { insertViewportMenu } from "../views/main-diagram/viewportMenuMarkup.ts";
import { insertClassEditorDialog } from "../views/classes-window/classEditorDialogMarkup.ts";
import { insertClassesWindow } from "../views/classes-window/classesWindowMarkup.ts";
import { insertWalkBackDialog } from "../views/inspector/walkBackDialogMarkup.ts";
import { insertMissingClassDefsDialog } from "../views/inspector/missingClassDefsDialogMarkup.ts";

function getThemeStyle(): string {
    return `  :root { --bg: #fff; --bg-light: #f5f5f5; --bg-card: #fafafa; --text: #000; --text-quiet: #666; --line: #ccc; --line-soft: #ddd; --border-strong: #333; --border-input: #555; --border-mid: #888; --error: red; --select-stroke: #1565c0; --preview-stroke: #ef6c00; --mask: rgba(0,0,0,0.55); --tok-comment: #6e7781; --tok-keyword: #8250df; --tok-block-name: #0550ae; --tok-block-text: #116329; }
  body.dark { color-scheme: dark; --bg: #1e1e1e; --bg-light: #2b2b2b; --bg-card: #2b2b2b; --text: #e6e6e6; --text-quiet: #a0a0a0; --line: #555; --line-soft: #555; --border-strong: #999; --border-input: #999; --border-mid: #999; --error: #ff6b6b; --select-stroke: #64b5f6; --preview-stroke: #ffb74d; --mask: rgba(255,255,255,0.55); --tok-comment: #8b949e; --tok-keyword: #d2a8ff; --tok-block-name: #79c0ff; --tok-block-text: #7ee787; }`;
}

function getLayoutStyle(): string {
    return `  body { margin: 0; display: flex; flex-direction: column; height: 100vh; font-family: sans-serif; background: var(--bg); color: var(--text); }
  #main { flex: 1; display: flex; min-height: 0; }
  #workspace { flex: 1 1 auto; min-width: 0; display: flex; min-height: 0; }
  .error-line-link { background: none; border: 0; padding: 0; font: inherit; color: inherit; text-decoration: underline; cursor: pointer; }
  /*
    The hidden Mermaid measuring box needs the same code style, or Mermaid sizes the node too small.
  */
  #diagram code, #phoneDiagram code, body > div[id^="ddiagram-"] code { font-family: monospace; padding: 0 4px; border-radius: 3px; background: rgba(0,0,0,0.12); }`;
}

function getFormStyle(): string {
    return `  #centerColumn { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; }
  .inspector-text-row { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; }
  .inspector-text-row input { flex: 1; min-width: 0; padding: 6px 8px; border: 2px solid var(--border-input); border-radius: 4px; font: inherit; }
  input[type="color"], .inspector-text-row input[type="color"] { flex: none; width: 32px; height: 32px; padding: 0; border: 2px solid var(--border-input); border-radius: 4px; background: none; cursor: pointer; }
  input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
  input[type="color"]::-webkit-color-swatch { border: none; border-radius: 2px; }
  dialog { color: var(--text); background: var(--bg); border: 1px solid var(--line-soft); border-radius: 12px; padding: 16px; }
  dialog::backdrop { background: rgba(0,0,0,0.5); }
  dialog menu { display: flex; justify-content: flex-end; gap: 8px; padding: 0; margin: 12px 0 0; }
  .dialog-error { color: var(--error); min-height: 1.2em; font-size: 13px; }`;
}

function insertSharedStyle(): void {
    const style = document.createElement("style");
    style.textContent = [getThemeStyle(), getLayoutStyle(), getFormStyle()].join("\n");
    document.head.append(style);
}

function insertWorkspaceViews(): void {
    const main = document.querySelector("#main")!;
    const workspace = document.querySelector("#workspace")!;
    insertEditorDrawer(workspace);
    insertNodeActionsBar(workspace);
    workspace.insertAdjacentHTML("beforeend", '<div id="centerColumn"></div>');
    const centerColumn = document.querySelector("#centerColumn")!;
    insertMainDiagram(centerColumn);
    insertInspector(centerColumn);
    insertPhone(main);
}

export function insertPageShell(): void {
    insertSharedStyle();
    insertHeaderBar(document.body);
    document.body.insertAdjacentHTML("beforeend", '<div id="main"><div id="workspace"></div></div>');
    insertWorkspaceViews();
    insertInspectorRetiredTemplate(document.body);
    insertInspectorNotice(document.body);
    insertViewportMenu(document.body);
    insertClassEditorDialog(document.body);
    insertClassesWindow(document.body);
    insertWalkBackDialog(document.body);
    insertMissingClassDefsDialog(document.body);
}
