import { executeExpression } from "./cdp.ts";
import { dispatchClickOnActionMenuItemByAction, openActionMenuOnSelection } from "./action-menu-helpers.ts";

export async function readInspectorState() {
    // Scenario: read the inspector's visibility, title, and Text value in one round trip.
    // const json = await executeExpression(`JSON.stringify({
    const json = await executeExpression<string>(`JSON.stringify({
    hidden: document.getElementById('nodeInspector').hidden,
    title: document.getElementById('nodeInspectorTitle').textContent,
    text: document.getElementById('nodeTextInput').value,
  })`);
    // return JSON.parse(json);
    return JSON.parse(json) as { hidden: boolean; title: string; text: string };
}

function getInspectorPlacementExpression(): string {
    return `JSON.stringify((() => {
    const card = document.getElementById('nodeInspector').getBoundingClientRect();
    const drawer = document.getElementById('drawer').getBoundingClientRect();
    const main = document.getElementById('main').getBoundingClientRect();
    return {
      atDrawerEdge: Math.abs(card.left - drawer.right) <= 1,
      atContentTop: Math.abs(card.top - main.top) <= 1,
      left: card.left, top: card.top, drawerRight: drawer.right, mainTop: main.top, width: card.width,
    };
  })())`;
}

export async function getInspectorPlacement() {
    // Scenario: where the card sits relative to the editor drawer and main content area.
    const json = await executeExpression<string>(getInspectorPlacementExpression());
    // return JSON.parse(json);
    return JSON.parse(json) as { atDrawerEdge: boolean; atContentTop: boolean; left: number; top: number; drawerRight: number; mainTop: number; width: number };
}

function parseDestinationStateJson(json: string): { hidden: boolean; value: string; dismiss: string; options: { value: string; text: string }[] } {
    return JSON.parse(json);
}

function parseInspectorActionsJson(json: string): { action?: string; text: string; spanTwoColumns: boolean }[] {
    return JSON.parse(json);
}

function parseInspectorFocusJson(json: string): { activeId?: string; selectedId: string } {
    return JSON.parse(json);
}

function parseDestinationRenderJson(json: string): { display: string; labelText: string; optionCount: number } {
    return JSON.parse(json);
}

export async function readDestinationState() {
    // return executeExpression(`JSON.stringify((() => {
    // })())`).then(JSON.parse);
    return executeExpression<string>(`JSON.stringify((() => {
    const row = document.getElementById('destinationRow');
    const select = document.getElementById('destinationSelect');
    return { hidden: row.hidden, value: select.value, dismiss: document.getElementById('nodeInspectorDismissBtn').textContent, options: Array.from(select.options).map(option => ({ value: option.value, text: option.textContent })) };
  })())`).then(parseDestinationStateJson);
}

export async function selectDestination(value: string) {
    await executeExpression(`(() => { const select = document.getElementById('destinationSelect'); select.value = ${JSON.stringify('PLACEHOLDER')}; select.dispatchEvent(new Event('change', { bubbles: true })); })()`.replace(JSON.stringify('PLACEHOLDER'), JSON.stringify(value)));
    await executeExpression('window.editorActionPromise');
}

// Graph actions live in the right-click menu: right-click the selected block, then click the item.
export async function triggerInspectorAction(action: string) {
    // await executeExpression(`document.querySelector('[data-action="${action}"]').click()`);
    // await executeExpression('window.editorActionPromise');
    await openActionMenuOnSelection();
    await dispatchClickOnActionMenuItemByAction(action);
}

export async function readInspectorActions() {
    // return executeExpression(`JSON.stringify(Array.from(document.querySelectorAll('#nodeInspectorActions button')).map(button => ({ action: button.dataset.action, text: button.textContent, spanTwoColumns: button.classList.contains('span-2') })))`).then(JSON.parse);
    // return executeExpression<string>(`JSON.stringify(Array.from(document.querySelectorAll('#nodeInspectorActions button')).map(button => ({ action: button.dataset.action, text: button.textContent, spanTwoColumns: button.classList.contains('span-2') })))`).then((json): { action?: string; text: string; spanTwoColumns: boolean }[] => JSON.parse(json));
    // Task 153: the buttons show pictures, so the tooltip holds the words.
    return executeExpression<string>(`JSON.stringify(Array.from(document.querySelectorAll('#nodeInspectorActions button')).map(button => ({ action: button.dataset.action, text: button.title, spanTwoColumns: button.classList.contains('span-2') })))`).then(parseInspectorActionsJson);
}

export async function readInspectorFocus() {
    // return executeExpression(`JSON.stringify({ activeId: document.activeElement?.id, selectedId: document.getElementById('selectedNode').textContent })`).then(JSON.parse);
    return executeExpression<string>(`JSON.stringify({ activeId: document.activeElement?.id, selectedId: document.getElementById('selectedNode').textContent })`).then(parseInspectorFocusJson);
}

export async function readDestinationRender() {
    // Reads the destination row's rendered display, label text, and option count.
    // return executeExpression(`JSON.stringify((() => {
    // })())`).then(JSON.parse);
    return executeExpression<string>(`JSON.stringify((() => {
    const row = document.getElementById('destinationRow');
    const select = document.getElementById('destinationSelect');
    return { display: getComputedStyle(row).display, labelText: row.querySelector('span').textContent, optionCount: select.options.length };
  })())`).then(parseDestinationRenderJson);
}
