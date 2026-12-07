import assert from 'node:assert/strict';
import { executeExpression } from '../../cdp.ts';
import { resetEditorFixture, setEditorSource } from '../../editor-helpers.ts';
import { triggerInspectorAction } from '../../inspectorHelpers.ts';
import { isActionMenuItemDisabled } from '../../action-menu-helpers.ts';
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, readErrorLog } from '../../filtered-route-view-helpers.ts';

export async function loadFullDiagram() {
    await resetEditorFixture();
    // A view stays on until a diagram is loaded, so reset first and then set the source.
    await setEditorSource(getFilteredRouteViewSource());
}

export async function enableOnePathView() {
    await loadFullDiagram();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
}

export async function selectBlock(id: string) {
    await executeExpression(`selectEditorNode('${id}')`);
}

export function isActionDisabled(action: string): Promise<boolean> {
    return isActionMenuItemDisabled(action);
}

export function readSource(): Promise<string> {
    return executeExpression('codeBox.value');
}

export function readNotice(): Promise<string> {
    return executeExpression("document.getElementById('inspectorNotice').hidden ? '' : document.getElementById('inspectorNotice').textContent");
}

export function isSourceReadOnly(): Promise<boolean> {
    return executeExpression('codeBox.readOnly');
}

export async function assertDecisionSplicedWithOneChoice(action: string) {
    await enableOnePathView();
    await selectBlock('B_YES');
    await triggerInspectorAction(action);
    const source = await readSource();
    assert.ok(source.includes('B_YES --> Q_NEW_1'), source);
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_Y'), source);
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y --> B_END'), source);
    assert.ok(!source.includes('Q_CHOICE_NEW_1_N'), source);
    assert.ok(!source.includes('B_YES --> B_END'), source);
    assert.equal(await readErrorLog(), '');
}
