import assert from 'node:assert/strict';
import { executeExpression, send } from '../../cdp.ts';
import { resetEditorFixture, setEditorSource } from '../../editor-helpers.ts';
import { KeyName, dispatchKeyPress } from '../../real-input.ts';
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, readErrorLog, readShownNodeIds } from '../../filtered-route-view-helpers.ts';

export function getYesNodeIds(): string[] {
    return ['B_END', 'B_START', 'B_YES', 'Q_ASK', 'Q_CHOICE_ASK_YES'];
}

export async function setEditorSourceAndSelectOnePathView(source: string = getFilteredRouteViewSource()) {
    await resetEditorFixture();
    await setEditorSource(source);
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
}

export async function selectBlock(id: string) {
    await executeExpression(`selectEditorNode('${id}')`);
}

export async function writeInput(inputId: string, value: string) {
    await executeExpression(`(() => { const input = document.getElementById('${inputId}'); input.value = ${JSON.stringify(value)}; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await executeExpression('window.editorActionPromise');
}

export async function renameSelectedBlock(namePart: string) {
    await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
    for (const character of namePart)
        await send('Input.dispatchKeyEvent', { type: 'char', text: character, key: character });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression('window.editorActionPromise');
}

export function readSelectedId(): Promise<string | null> {
    return executeExpression('selectedEditorNodeId');
}

export function readPathLabel(): Promise<string> {
    return executeExpression("document.getElementById('viewPathLabel').textContent");
}

export async function assertShownOnFirstPath(expectedIds: string[]) {
    assert.deepEqual(await readShownNodeIds(), [...expectedIds].sort());
    assert.equal(await readPathLabel(), 'Path 0x00');
    assert.equal(await readErrorLog(), '');
}
