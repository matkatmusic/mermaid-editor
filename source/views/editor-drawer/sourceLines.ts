// import { codeBox, drawer, drawerToggle, sourceGutter } from '../../app/dom.ts';
import { codeBox, drawer, drawerToggle } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import type { SearchMatch } from '../../model/sourceSearch.ts';
import { findNodeLineIndex } from '../../model/editorParse.ts';
import { findSubgraph } from '../../model/subgraph.ts';

// export function measureSourceLines() {
//   const style = getComputedStyle(codeBox);
//   const mirror = document.createElement('div');
//   mirror.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;width:${codeBox.clientWidth}px;padding:${style.padding};font:${style.font};line-height:${style.lineHeight};`;
//   for (const line of codeBox.value.split('\n')) {
//     const lineEl = document.createElement('div');
//     lineEl.textContent = line || ' ';
//     mirror.append(lineEl);
//   }
//   document.body.append(mirror);
//   const tops: number[] = [];
//   for (const lineEl of mirror.children)
//     tops.push((lineEl as HTMLElement).offsetTop);
//   const end = mirror.offsetHeight;
//   mirror.remove();
//   return { tops, end };
// }

// function renderGutter(tops: number[], end: number) {
//   const content = document.createElement('div');
//   content.style.height = end + 'px';
//   for (let i = 0; i < tops.length; i++) {
//     const numberEl = document.createElement('span');
//     numberEl.textContent = String(i + 1);
//     numberEl.style.top = tops[i] + 'px';
//     content.append(numberEl);
//   }
//   sourceGutter.replaceChildren(content);
//   sourceGutter.scrollTop = codeBox.scrollTop;
// }

// function renderSelectedLineBand(tops: number[], end: number) {
//   const id = state.selectedEditorNodeId;
//   const lineIndex = id ? findNodeLineIndex(codeBox.value.split('\n'), id) : -1;
//   const hasSelectedLine = lineIndex !== -1;
//   if (!hasSelectedLine) {
//     codeBox.style.backgroundImage = 'none';
//     return;
//   }
//   const top = tops[lineIndex];
//   const isLastLine = lineIndex === tops.length - 1;
//   const bottom = isLastLine ? end - parseFloat(getComputedStyle(codeBox).paddingBottom) : tops[lineIndex + 1];
//   const band = 'color-mix(in srgb, var(--select-stroke) 25%, transparent)';
//   codeBox.style.backgroundImage = `linear-gradient(transparent ${top}px, ${band} ${top}px, ${band} ${bottom}px, transparent ${bottom}px)`;
// }

export function renderSourceLines() {
    // const { tops, end } = measureSourceLines();
    // renderGutter(tops, end);
    // renderSelectedLineBand(tops, end);
    const state = getState();
    const id = state.selectedEditorNodeId;
    // const lineIndex = id ? findNodeLineIndex(codeBox.value.split('\n'), id) : -1;
    let lineIndex = id ? findNodeLineIndex(codeBox.value.split('\n'), id) : -1;
    if (state.selectedSubgraphId)
        lineIndex = findSubgraph(codeBox.value.split('\n'), state.selectedSubgraphId)?.lineIndex ?? -1;
    codeBox.markSelectedLine(lineIndex);
}

export function selectMatchInSourceEditor(match: SearchMatch) {
    const isDrawerClosed = drawer.classList.contains('closed');
    if (isDrawerClosed)
        drawerToggle.click();
    // setSelectionRange on an unfocused textarea keeps the cursor in the Search box.
    codeBox.setSelectionRange(match.start, match.end);
    const lineIndex = codeBox.value.slice(0, match.start).split('\n').length - 1;
    // const { tops } = measureSourceLines();
    // codeBox.scrollTop = tops[lineIndex] - parseFloat(getComputedStyle(codeBox).paddingTop);
    codeBox.setScrollToLine(lineIndex);
}

function setCodeBoxScrollToLine(lineNum: number) {
    // const { tops } = measureSourceLines();
    // codeBox.scrollTop = tops[lineNum] - parseFloat(getComputedStyle(codeBox).paddingTop);
    codeBox.setScrollToLine(lineNum);
}

function isDefinitionLineOfId(lines: string[], lineIndex: number, id: string): boolean {
    const trimmed = lines[lineIndex].trim();
    const startsWithId = trimmed.startsWith(id);
    const isNodeDefinition = startsWithId && ['[', '{', '('].includes(trimmed.charAt(id.length));
    const isSubgraphDefinition = findSubgraph(lines, id)?.lineIndex === lineIndex;
    const isDefinitionLine = isNodeDefinition || isSubgraphDefinition;
    return isDefinitionLine;
}

function selectLineInCodeBox(lineIndex: number, start: number, lineLength: number) {
    // if (!drawer.classList.contains('closed')) {
    //   const fullText = codeBox.value;
    //   codeBox.value = fullText.slice(0, start + lineLength);
    //   codeBox.scrollTop = codeBox.scrollHeight;
    //   codeBox.value = fullText;
    // }
    const isDrawerOpen = !drawer.classList.contains('closed');
    if (isDrawerOpen)
        setCodeBoxScrollToLine(lineIndex);
    // codeBox.focus({ preventScroll: true });
    codeBox.focus();
    codeBox.setSelectionRange(start, start + lineLength);
    codeBox.blur();
}

export function selectNodeSourceLine(id: string) {
    const lines = codeBox.value.split('\n');
    let start = 0;
    for (let i = 0; i < lines.length; i++) {
        const isDefinitionLine = isDefinitionLineOfId(lines, i, id);
        // if (isNodeDefinition) {
        if (isDefinitionLine) {
            selectLineInCodeBox(i, start, lines[i].length);
            return;
        }
        start += lines[i].length + 1;
    }
}

// function syncGutterScroll() {
//   sourceGutter.scrollTop = codeBox.scrollTop;
// }

// codeBox.addEventListener('scroll', syncGutterScroll);
// new ResizeObserver(renderSourceLines).observe(codeBox);
