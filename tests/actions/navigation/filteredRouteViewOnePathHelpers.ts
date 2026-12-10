import assert from 'node:assert/strict';
import { executeExpression } from '../../cdp.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filteredRouteViewHelpers.ts';
import { getFilteredRouteViewSource,loadFilteredRouteViewSource, readErrorLog } from '../../filteredRouteViewHelpers.ts';
import { getLoopSource } from './filteredRouteViewCopyHelpers.ts';

export { getLoopSource };

// The No branch is hidden on Path 1; its block has a size, a note and a class.
export function getHiddenDetailSource(): string {
    return [
        getFilteredRouteViewSource(),
        '  %% ==props==: {"blockId":"B_NO","width":240,"height":80,"note":"hidden note"}',
        '  classDef warm fill:#f00,stroke:#000',
        '  class B_NO warm',
    ].join('\n');
}

export function getFirstPathNodeIds(): string[] {
    return ['B_END', 'B_START', 'B_YES', 'Q_ASK', 'Q_CHOICE_ASK_YES'];
}

export function getSecondPathNodeIds(): string[] {
    return ['B_END', 'B_NO', 'B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO'];
}

export function getAllNodeIds(): string[] {
    return ['B_END', 'B_NO', 'B_START', 'B_YES', 'Q_ASK', 'Q_CHOICE_ASK_NO', 'Q_CHOICE_ASK_YES'];
}

export async function enableOnePathViewForSource(source: string = getHiddenDetailSource()) {
    await loadFilteredRouteViewSource(source);
    // B_NO is hidden on Path 1; the loop source has no B_NO.
    const isHiddenDetailSource = source === getHiddenDetailSource();
    if (isHiddenDetailSource)
        await executeExpression("selectEditorNode('B_NO')");
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
}

export function readText(id: string): Promise<string> {
    return executeExpression(`document.getElementById('${id}').textContent.trim()`);
}

export function readProperty(id: string, property: string): Promise<unknown> {
    return executeExpression(`document.getElementById('${id}').${property}`);
}

export async function assertViewIsOff() {
    assert.equal(await readProperty('filteredRouteViewControls', 'hidden'), true);
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewSelect').value"), 'all');
    assert.equal(await readErrorLog(), '');
}

export async function replaceSourceAndRender(from: string, to: string) {
    await executeExpression(`codeBox.value = codeBox.value.replace(${JSON.stringify(from)}, ${JSON.stringify(to)}); render()`);
}
