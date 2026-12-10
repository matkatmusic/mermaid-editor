function getOutputStyle(): string {
    return `  #output { flex: 1; min-width: 0; height: 100%; overflow: auto; padding: 12px; box-sizing: border-box; container-type: size; }
  /*
    Half a pane of empty space on every side lets an edge node scroll to the center.
  */
  /*
    max-content: a full-width #diagram spends all its width on padding, so a narrow diagram cannot scroll sideways.
  */
  #diagram { padding: 50cqh 50cqw; width: max-content; }`;
}

function getDiagramElementsStyle(): string {
    return `  #diagram svg { max-width: none !important; }
  body > div[id^="ddiagram-"] { position: fixed; visibility: hidden; }
  #error { color: var(--error); white-space: pre-wrap; padding: 12px; }
  #diagram .dim { opacity: 0.15; }
  /*
    A label's negative margin (node-size.ts) puts its text outside the box, so the box must stay visible.
  */
  #diagram foreignObject { overflow: visible; }`;
}

function getLevelBadgeStyle(): string {
    return `  /* The level badge of a block (node-level.ts). Not under #diagram: Mermaid measures each label outside #diagram. */
  .level-badge { display: block; width: fit-content; margin: 0 auto 2px; padding: 0 5px; border: 1px solid #fff; border-radius: 8px; background: #1a1a1a; color: #fff; font-weight: bold; line-height: 1.3; white-space: nowrap; }
  .level-badge-1 { font-size: 10px; }
  .level-badge-2 { font-size: 11px; }
  .level-badge-3 { font-size: 12px; }
  .level-badge-4 { font-size: 13px; }
  .level-badge-5 { font-size: 14px; }
  /*
    Block text keeps each typed space. Not under #diagram, for the same reason; inner divs are from node-size.ts.
  */
  .node .nodeLabel, .node .nodeLabel div div:not(.level-badge) { white-space: break-spaces; }`;
}

function getBlockMarkStyle(): string {
    return `  /* Level rules (nodeLevelMarks.ts) come before the selected rule, so a selected block keeps its border. */
  #diagram g.node[data-level] rect, #diagram g.node[data-level] path, #diagram g.node[data-level] polygon { stroke-width: var(--level-border) !important; }
  /* #diagram g.node[data-level] .nodeLabel, #diagram g.node[data-level] .nodeLabel div:not(.level-badge), #diagram g.node[data-level] .nodeLabel p { color: var(--level-text) !important; } */
  #diagram g.node:is([data-level], [data-levels-off]) .nodeLabel,#diagram g.node:is([data-level], [data-levels-off]) .nodeLabel div:not(.level-badge), #diagram g.node:is([data-level], [data-levels-off]) .nodeLabel p { color: var(--level-text) !important; }
  #diagram g.node.editor-selected rect, #diagram g.node.editor-selected path, #diagram g.node.editor-selected polygon { stroke: var(--select-stroke) !important; stroke-width: 4px !important; }
  #diagram g.cluster.editor-selected > rect { stroke: var(--select-stroke) !important; stroke-width: 4px !important; }
  #diagram g.node.menu-dimmed { opacity: 0.25; }
  #diagram g.node.editor-preview rect, #diagram g.node.editor-preview path, #diagram g.node.editor-preview polygon { stroke: var(--preview-stroke) !important; stroke-width: 4px !important; stroke-dasharray: 6 4; }
  /* #diagram .nodeLabel[contenteditable="true"] { outline: 2px solid #1565c0; background: #fff; } */`;
}

function getPopupStyle(): string {
    return `  #multiSelectBadge { position: absolute; top: 8px; left: 8px; z-index: 2147483647; pointer-events: none; padding: 4px 10px; border-radius: 12px; background: var(--select-stroke); color: #fff; font: 13px/1.3 sans-serif; }
  #centerColumn > #output { flex: 1; min-height: 0; height: auto; }
  .note-dot { stroke: #fff; stroke-width: 1.5; pointer-events: none; }
  /*
    The pulse is from the Phone view (phone-markup.ts): 4 times 0.75 s is the 3 s of the popup.
  */
  #notInDiagramPopup { position: absolute; transform: translate(-50%, -50%); z-index: 1000; pointer-events: none; white-space: nowrap; padding: 10px 18px; border-radius: 8px; background: var(--bg-card); color: var(--text); border: 1px solid var(--line); font: 16px/1.3 sans-serif; animation: phone-clicked-pulse 0.75s ease-in-out 4; }`;
}

function getMinimapStyle(): string {
    return `  /* #minimap { position: absolute; z-index: 20; width: 320px; height: 224px; padding: 12px; box-sizing: border-box; overflow: hidden; border-radius: 12px; background: #e8e8ee; box-shadow: 0 2px 8px rgba(0,0,0,0.35); cursor: crosshair; } */
  #minimap { position: absolute; z-index: 20; padding: 6px; overflow: hidden; border-radius: 12px; background: #e8e8ee; box-shadow: 0 2px 8px rgba(0,0,0,0.35); cursor: crosshair; }
  #minimap[hidden] { display: none; }
  body.dark #minimap { background: #25252b; }
  /* #minimapDrawing { display: block; width: 100%; height: 100%; overflow: visible; touch-action: none; } */
  #minimapDrawing { display: block; overflow: visible; touch-action: none; }`;
}

function getMinimapShapeStyle(): string {
    return `  /*
    The stroke keeps one screen pixel, so a tiny block of a very large diagram still shows.
  */
  #minimapShapes * { stroke: #a4a4ac; stroke-width: 1px; vector-effect: non-scaling-stroke; }
  #minimapShapes rect { fill: #a4a4ac; }
  #minimapShapes path { fill: none; }
  body.dark #minimapShapes * { stroke: #5f5f66; }
  body.dark #minimapShapes rect { fill: #5f5f66; }`;
}

function getClusterStyle(): string {
    return `  /* Subgraph box: Mermaid dark colors give a white box and title, because render.ts block colors are light. */
  body.dark #diagram g.cluster rect { fill: var(--bg-light); stroke: var(--line); }
  body.dark #diagram g.cluster .nodeLabel, body.dark #diagram g.cluster .nodeLabel p { color: var(--text); }
  /*
    Mermaid puts a class fill in the box style. Its title is black, like the text of a classed block.
  */
  body.dark #diagram g.cluster:has(> rect[style*="fill"]) .nodeLabel, body.dark #diagram g.cluster:has(> rect[style*="fill"]) .nodeLabel p { color: #000; }`;
}

function getOpenFileMessageStyle(): string {
    return `  #minimapView { fill: rgba(120,120,220,0.35); }
  /*
    The message fills the visible part of #output, so its text is in the center of it.
  */
  #openFileMessage { width: 100cqw; height: 100cqh; display: grid; place-content: center; color: var(--text-quiet); font: 20px sans-serif; }
  #openFileMessage[hidden] { display: none; }
  /*
    The empty drawing and error box have padding, which would let the user scroll the message away.
  */
  #openFileMessage:not([hidden]) ~ * { display: none; }`;
}

export function getMainDiagramStyle(): string {
    return [
        getOutputStyle(),
        getDiagramElementsStyle(),
        getLevelBadgeStyle(),
        getBlockMarkStyle(),
        getPopupStyle(),
        getMinimapStyle(),
        getMinimapShapeStyle(),
        getClusterStyle(),
        getOpenFileMessageStyle(),
    ].join("\n");
}

export function getMainDiagramMarkup(): string {
    return `    <div id="multiSelectBadge" hidden></div>
    <div id="notInDiagramPopup" hidden></div>
    <div id="output">
      <div id="openFileMessage" hidden>Open a file</div>
      <div id="diagram"></div>
      <div id="error"></div>
    </div>
    <div id="minimap" hidden>
      <svg id="minimapDrawing" aria-label="Minimap of the diagram"><g id="minimapShapes"></g><rect id="minimapView"></rect></svg>
    </div>`;
}

export function insertMainDiagram(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getMainDiagramStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", getMainDiagramMarkup());
}
