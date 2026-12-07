import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { getScrollFixtureName, loadScrollFixtureSource } from "../../fixtures.ts";
import { dispatchNodeClick, openEditorDrawer, getOutputScrollTop } from "../../editor-helpers.ts";

function getFarNodeId() {
    return "B_SELF_CREATE_SYNTHETIC_IMPACT_STATEMENT";
}

// async function selectedLineBounds() {
//   // Measure the soft-wrapped selected line with a hidden copy of the textarea text.
//   // return executeExpression(`JSON.stringify((() => {
//   return executeExpression<string>(`JSON.stringify((() => {
//     const style = getComputedStyle(codeBox);
//     const mirror = document.createElement('div');
//     for (const name of ['fontFamily', 'fontSize', 'lineHeight', 'letterSpacing', 'tabSize', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth', 'boxSizing'])
//       mirror.style[name] = style[name];
//     mirror.style.position = 'absolute';
//     mirror.style.visibility = 'hidden';
//     mirror.style.width = codeBox.clientWidth + 'px';
//     mirror.style.whiteSpace = 'pre-wrap';
//     mirror.style.overflowWrap = 'break-word';
//     mirror.textContent = codeBox.value.slice(0, codeBox.selectionStart);
//     const marker = document.createElement('span');
//     marker.textContent = codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd) || '.';
//     mirror.appendChild(marker);
//     document.body.appendChild(mirror);
//     const top = marker.offsetTop;
//     const bottom = top + marker.offsetHeight;
//     mirror.remove();
//     return { top, bottom, viewTop: codeBox.scrollTop, viewBottom: codeBox.scrollTop + codeBox.clientHeight };
//   })())`)
//     // })())`).then(JSON.parse);
//     .then((json) => JSON.parse(json) as { top: number; bottom: number; viewTop: number; viewBottom: number });
// }

// The selected line and the visible area of the source editor, both in page pixels.
async function measureSelectedLineBounds() {
    const selectedLine = "[...document.querySelectorAll('#code .cm-line')].find((element) => element.textContent === codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd))";
    // The editor draws and scrolls one frame after the click.
    await waitForExpression(`(() => { const line = ${selectedLine}; if (!line) return false; const rect = line.getBoundingClientRect(); const view = document.querySelector('#code .cm-scroller').getBoundingClientRect(); return rect.top >= view.top - 1 && rect.bottom <= view.bottom + 1; })()`);
    return executeExpression<string>(`JSON.stringify((() => {
    const rect = ${selectedLine}.getBoundingClientRect();
    const view = document.querySelector('#code .cm-scroller').getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, viewTop: view.top, viewBottom: view.bottom };
  })())`)
        .then(parseBounds);
}

function parseBounds(json: string) {
    return JSON.parse(json) as { top: number; bottom: number; viewTop: number; viewBottom: number };
}

async function assertSelectedLineIsVisibleAndNothingElseScrolls() {
    await executeExpression("codeBox.scrollTop = 0; document.getElementById('output').scrollTop = 150");
    const outputBefore = await getOutputScrollTop();
    const pageBefore = await executeExpression("document.scrollingElement.scrollTop");
    await dispatchNodeClick(getFarNodeId());
    const bounds = await measureSelectedLineBounds();
    // 1 pixel of room: the editor scrolls in whole pixels and its lines start on half pixels.
    const isTopVisible = bounds.top >= bounds.viewTop - 1;
    const isBottomVisible = bounds.bottom <= bounds.viewBottom + 1;
    assert.ok(isTopVisible && isBottomVisible, JSON.stringify(bounds));
    assert.equal(await getOutputScrollTop(), outputBefore);
    assert.equal(await executeExpression("document.scrollingElement.scrollTop"), pageBefore);
}

async function assertSourceDoesNotScrollWhenDrawerIsClosed() {
    await executeExpression("document.getElementById('drawerToggle').click()");
    assert.ok(await executeExpression("document.getElementById('drawer').classList.contains('closed')"));
    await executeExpression("codeBox.scrollTop = 0");
    await dispatchNodeClick(getFarNodeId());
    // The editor scrolls one frame later, so wait before the check that nothing scrolled.
    await waitForTwoFrames();
    assert.equal(await executeExpression("codeBox.scrollTop"), 0);
}

async function assertClickingANodeScrollsTheSourceOnlyWhenTheDrawerIsOpen() {
    // Scenario: a node click scrolls the source only when the drawer is open.
    await executeExpression(`loadDiagram(${JSON.stringify(getScrollFixtureName())})`);
    assert.ok(await executeExpression("codeBox.scrollHeight > codeBox.clientHeight"));
    // Step: with the drawer open, the selected line ends up in the visible area and nothing else scrolls.
    await assertSelectedLineIsVisibleAndNothingElseScrolls();
    // Step: with the drawer collapsed, the source does not scroll.
    await assertSourceDoesNotScrollWhenDrawerIsClosed();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getScrollFixtureName()}`, { method: "PUT", body: loadScrollFixtureSource() });
}

function registerEditorSourceScrollTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_node_scrolls_the_source_to_its_declaration_only_when_the_drawer_is_open", assertClickingANodeScrollsTheSourceOnlyWhenTheDrawerIsOpen);
}

describe("editor-source-scroll", registerEditorSourceScrollTests);
