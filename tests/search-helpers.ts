// import { executeExpression, waitForRender, waitMilliseconds } from "./cdp.ts";
import { executeExpression, waitForExpression, waitForRender, waitMilliseconds } from "./cdp.ts";
import { getSearchFixtureSource } from "./fixtures.ts";
import { resetEditorFixture, selectEditorNode, setEditorSource } from "./editor-helpers.ts";

export async function setSearchQuery(query: string) {
    // Scenario: put text in the search field and fire the input event that one keypress fires.
    // await executeExpression(`(() => { const input = document.getElementById('searchInput'); input.value = ${JSON.stringify(query)}; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await executeExpression(`(() => { window.renderIdBeforeSearch = state.renderId; const input = document.getElementById('searchInput'); input.value = ${JSON.stringify(query)}; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    // A second render started before the keypress's own render ends discards that render's centering.
    // await waitMilliseconds(500);
    // await waitForExpression("state.renderId === window.renderIdBeforeSearch || document.querySelector('#diagram svg')?.id === 'diagram-' + (state.renderId - 1)");
    await waitForExpression("state.renderId === window.renderIdBeforeSearch || document.getElementById('diagram').dataset.renderId === String(state.renderId - 1)");
    await waitForRender();
}

function getSearchStateExpression(): string {
    return `JSON.stringify({
    selected: document.getElementById('selectedNode').textContent,
    inspectorHidden: document.getElementById('nodeInspector').hidden,
    value: document.getElementById('searchInput').value,
    clearHidden: document.getElementById('searchClearBtn').hidden,
    previousHidden: document.getElementById('searchPreviousBtn').hidden,
    nextHidden: document.getElementById('searchNextBtn').hidden,
    counter: document.getElementById('searchCounter').textContent,
    counterHidden: document.getElementById('searchCounter').hidden,
  })`;
}

interface SearchState {
    selected: string;
    inspectorHidden: boolean;
    value: string;
    clearHidden: boolean;
    previousHidden: boolean;
    nextHidden: boolean;
    counter: string;
    counterHidden: boolean;
}

export async function searchState(): Promise<SearchState> {
    // Scenario: read the selection, the inspector, and every search control in one round trip.
    const json = await executeExpression<string>(getSearchStateExpression());
    return JSON.parse(json) as SearchState;
}

export async function resetSearchTestState() {
    // Scenario: load the search fixture, drop any selection, and empty the search field.
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    await selectEditorNode(null);
    await setSearchQuery('');
}

export async function isNodeInMainView(id: string) {
    // The pane has padding around the diagram, so poll up to 3 seconds for the scroll.
    let isInView = false;
    for (let attempt = 0; attempt < 30 && !isInView; attempt++) {
        isInView = await executeExpression(`(() => {
      const pane = document.getElementById('output').getBoundingClientRect();
      const node = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
      const x = node.left + node.width / 2;
      const y = node.top + node.height / 2;
      return x >= pane.left && x <= pane.right && y >= pane.top && y <= pane.bottom;
    })()`);
        if (!isInView)
            await waitMilliseconds(100);
    }
    return isInView;
}
