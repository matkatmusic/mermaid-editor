import assert from 'node:assert/strict';
// import { executeExpression, send, waitMilliseconds } from '../../cdp.ts';
import { executeExpression, send } from '../../cdp.ts';
import { resetEditorFixture, setEditorSource } from '../../editorHelpers.ts';
import { triggerInspectorAction } from '../../inspectorHelpers.ts';
import { KeyName, dispatchMouseClickOnNode, dispatchKeyPress } from '../../realInput.ts';
// import { PATH_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../path-view-helpers.ts';
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, readErrorLog, readShownNodeIds } from '../../filteredRouteViewHelpers.ts';

export function getAllNodeIds(): string[] {
    return ['B_END', 'B_NO', 'B_START', 'B_YES', 'Q_ASK', 'Q_CHOICE_ASK_NO', 'Q_CHOICE_ASK_YES'];
}

export function getYesNodeIds(): string[] {
    return ['B_END', 'B_START', 'B_YES', 'Q_ASK', 'Q_CHOICE_ASK_YES'];
}

export function getNoNodeIds(): string[] {
    return ['B_END', 'B_NO', 'B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO'];
}

export async function loadFullDiagram() {
    await resetEditorFixture();
    await setEditorSource(getFilteredRouteViewSource());
    // await waitMilliseconds(500);
}

export async function loadFullDiagramAndSelectDownstreamView() {
    await loadFullDiagram();
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
}

export async function dispatchMouseClickOnFilterNode(id: string) {
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(600);
}

export async function selectBlock(id: string) {
    await executeExpression(`selectEditorNode('${id}')`);
}

export async function triggerInspectorActionByName(action: string) {
    await triggerInspectorAction(action);
    // await waitMilliseconds(600);
}

export function parseJsonStringArray(json: string): string[] {
    return JSON.parse(json);
}

export function readJson(expression: string) {
//    return executeExpression(`JSON.stringify(${expression})`).then(JSON.parse);
    return executeExpression<string>(`JSON.stringify(${expression})`).then(parseJsonStringArray);
}

export function isDisabled(selector: string): Promise<boolean> {
    return executeExpression(`document.querySelector('${selector}').disabled`);
}

export function isSourceReadOnly(): Promise<boolean> {
    return executeExpression('codeBox.readOnly');
}

export function readSource(): Promise<string> {
    return executeExpression('codeBox.value');
}

export function readTogglePressed(): Promise<string> {
    // return executeExpression("document.getElementById('downstreamViewBtn').getAttribute('aria-pressed')");
    return executeExpression("String(document.getElementById('filteredRouteViewSelect').value === 'downstream')");
}

export async function assertShown(expectedIds: string[]) {
    assert.deepEqual(await readShownNodeIds(), expectedIds);
    assert.equal(await readErrorLog(), '');
}

export async function assertViewIsOff() {
    assert.equal(await readTogglePressed(), 'false');
    assert.equal(await executeExpression("document.getElementById('downstreamViewControls').hidden"), true);
    assert.equal(await isSourceReadOnly(), false);
    assert.equal(await readErrorLog(), '');
}

export async function renameSelectedBlock(namePart: string) {
    await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
    for (const character of namePart)
        await send('Input.dispatchKeyEvent', { type: 'char', text: character, key: character });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression('window.editorActionPromise');
    // await waitMilliseconds(600);
}
