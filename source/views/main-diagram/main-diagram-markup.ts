export const mainDiagramStyle = `  #output { flex: 1; min-width: 0; height: 100%; overflow: auto; padding: 12px; box-sizing: border-box; container-type: size; }
  /* Half a pane of empty space on every side, so a node at the diagram's edge can still scroll to the exact center. */
  /* max-content: a full-width #diagram spends its whole width on the two paddings, so a narrow diagram has no room to scroll sideways. */
  #diagram { padding: 50cqh 50cqw; width: max-content; }
  #diagram svg { max-width: none !important; }
  body > div[id^="ddiagram-"] { position: fixed; visibility: hidden; }
  #error { color: var(--error); white-space: pre-wrap; padding: 12px; }
  #diagram .dim { opacity: 0.15; }
  /* The negative margin of a label (node-size.ts) puts its text 4 px outside the label box; the label box clips it unless it is visible. */
  #diagram foreignObject { overflow: visible; }
  /* The level badge of a block (node-level.ts). Not under #diagram: Mermaid measures each label outside #diagram. */
  .level-badge { display: block; width: fit-content; margin: 0 auto 2px; padding: 0 5px; border: 1px solid #fff; border-radius: 8px; background: #1a1a1a; color: #fff; font-weight: bold; line-height: 1.3; white-space: nowrap; }
  .level-badge-1 { font-size: 10px; }
  .level-badge-2 { font-size: 11px; }
  .level-badge-3 { font-size: 12px; }
  .level-badge-4 { font-size: 13px; }
  .level-badge-5 { font-size: 14px; }
  /* The block text keeps each space, as typed. Not under #diagram, for the same reason. The inner divs are those of a sized block (node-size.ts). */
  .node .nodeLabel, .node .nodeLabel div div:not(.level-badge) { white-space: break-spaces; }
  /* A block with a level (node-level-marks.ts). These rules come before the selected rule, so a selected block keeps its selected border. */
  #diagram g.node[data-level] rect, #diagram g.node[data-level] path, #diagram g.node[data-level] polygon { stroke-width: var(--level-border) !important; }
  /* #diagram g.node[data-level] .nodeLabel, #diagram g.node[data-level] .nodeLabel div:not(.level-badge), #diagram g.node[data-level] .nodeLabel p { color: var(--level-text) !important; } */
  #diagram g.node:is([data-level], [data-levels-off]) .nodeLabel,#diagram g.node:is([data-level], [data-levels-off]) .nodeLabel div:not(.level-badge), #diagram g.node:is([data-level], [data-levels-off]) .nodeLabel p { color: var(--level-text) !important; }
  #diagram g.node.editor-selected rect, #diagram g.node.editor-selected path, #diagram g.node.editor-selected polygon { stroke: var(--select-stroke) !important; stroke-width: 4px !important; }
  #diagram g.cluster.editor-selected > rect { stroke: var(--select-stroke) !important; stroke-width: 4px !important; }
  #diagram g.node.menu-dimmed { opacity: 0.25; }
  #diagram g.node.editor-preview rect, #diagram g.node.editor-preview path, #diagram g.node.editor-preview polygon { stroke: var(--preview-stroke) !important; stroke-width: 4px !important; stroke-dasharray: 6 4; }
  /* #diagram .nodeLabel[contenteditable="true"] { outline: 2px solid #1565c0; background: #fff; } */
  #multiSelectBadge { position: absolute; top: 8px; left: 8px; z-index: 2147483647; pointer-events: none; padding: 4px 10px; border-radius: 12px; background: var(--select-stroke); color: #fff; font: 13px/1.3 sans-serif; }
  #centerColumn > #output { flex: 1; min-height: 0; height: auto; }
  .note-dot { stroke: #fff; stroke-width: 1.5; pointer-events: none; }
  /* The pulse is the one of the Phone view (phone-markup.ts): 4 times 0.75 s is the 3 s that the popup shows. */
  #notInDiagramPopup { position: absolute; transform: translate(-50%, -50%); z-index: 1000; pointer-events: none; white-space: nowrap; padding: 10px 18px; border-radius: 8px; background: var(--bg-card); color: var(--text); border: 1px solid var(--line); font: 16px/1.3 sans-serif; animation: phone-clicked-pulse 0.75s ease-in-out 4; }
  /* #minimap { position: absolute; z-index: 20; width: 320px; height: 224px; padding: 12px; box-sizing: border-box; overflow: hidden; border-radius: 12px; background: #e8e8ee; box-shadow: 0 2px 8px rgba(0,0,0,0.35); cursor: crosshair; } */
  #minimap { position: absolute; z-index: 20; padding: 6px; overflow: hidden; border-radius: 12px; background: #e8e8ee; box-shadow: 0 2px 8px rgba(0,0,0,0.35); cursor: crosshair; }
  #minimap[hidden] { display: none; }
  body.dark #minimap { background: #25252b; }
  /* #minimapDrawing { display: block; width: 100%; height: 100%; overflow: visible; touch-action: none; } */
  #minimapDrawing { display: block; overflow: visible; touch-action: none; }
  /* The stroke keeps one screen pixel, so a tiny block of a very large diagram still shows. */
  #minimapShapes * { stroke: #a4a4ac; stroke-width: 1px; vector-effect: non-scaling-stroke; }
  #minimapShapes rect { fill: #a4a4ac; }
  #minimapShapes path { fill: none; }
  body.dark #minimapShapes * { stroke: #5f5f66; }
  body.dark #minimapShapes rect { fill: #5f5f66; }
  /* A subgraph box: the Mermaid dark colors give a white box with a white title, because the block colors of render.ts are light. */
  body.dark #diagram g.cluster rect { fill: var(--bg-light); stroke: var(--line); }
  body.dark #diagram g.cluster .nodeLabel, body.dark #diagram g.cluster .nodeLabel p { color: var(--text); }
  /* Mermaid puts the fill of a class in the style of the box. Its title is black, as the text of a block with a class is. */
  body.dark #diagram g.cluster:has(> rect[style*="fill"]) .nodeLabel, body.dark #diagram g.cluster:has(> rect[style*="fill"]) .nodeLabel p { color: #000; }
  #minimapView { fill: rgba(120,120,220,0.35); }
  /* The message fills the visible part of #output, so its text is in the center of it. */
  #openFileMessage { width: 100cqw; height: 100cqh; display: grid; place-content: center; color: var(--text-quiet); font: 20px sans-serif; }
  #openFileMessage[hidden] { display: none; }
  /* The empty drawing and error box have padding, which would let the user scroll the message away. */
  #openFileMessage:not([hidden]) ~ * { display: none; }`;

export const mainDiagramMarkup = `    <div id="multiSelectBadge" hidden></div>
    <div id="notInDiagramPopup" hidden></div>
    <div id="output">
      <div id="openFileMessage" hidden>Open a file</div>
      <div id="diagram"></div>
      <div id="error"></div>
    </div>
    <div id="minimap" hidden>
      <svg id="minimapDrawing" aria-label="Minimap of the diagram"><g id="minimapShapes"></g><rect id="minimapView"></rect></svg>
    </div>`;

export function insertMainDiagram(parent: Element) {
    const style = document.createElement("style");
    style.textContent = mainDiagramStyle;
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", mainDiagramMarkup);
}
