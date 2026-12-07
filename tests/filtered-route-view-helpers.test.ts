import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from './browser-harness.ts';
import { executeExpression } from './cdp.ts';
import { openEditorDrawer } from './editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender, dispatchClickWithMouse, loadFilteredRouteViewSource, readShownNodeIds } from './filtered-route-view-helpers.ts';

async function assertLoadFilteredRouteViewSourceShowsEveryNode() {
    // Action: load the default source.
    await loadFilteredRouteViewSource();
    // Check: the diagram shows all 7 blocks and decisions.
    const shownNodeIds = await readShownNodeIds();
    assert.equal(shownNodeIds.length, 7);
}

async function assertChooseFilteredRouteViewSetsTheMenuValue() {
    // Action: choose the one path view.
    await loadFilteredRouteViewSource();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // Check: the menu shows the one path choice.
    const menuValue = await executeExpression<string>(`document.getElementById('filteredRouteViewSelect').value`);
    assert.equal(menuValue, FilteredRouteViewChoice.OnePath);
}

async function assertDispatchClickWithMouseClicksTheElement() {
    // Action: click the diagram with a real mouse event and count the clicks.
    await loadFilteredRouteViewSource();
    await executeExpression(`window.helperClickCount = 0; document.getElementById('diagram').addEventListener('click', () => { window.helperClickCount += 1; })`);
    await dispatchClickWithMouse('#diagram');
    // Check: the element got one click.
    const clickCount = await executeExpression<number>('window.helperClickCount');
    assert.equal(clickCount, 1);
}

async function assertClickButtonWithMouseClicksTheElement() {
    // Action: click the functions only toggle, which starts a render, then read the menu.
    await loadFilteredRouteViewSource();
    await executeExpression(`document.getElementById('viewOptionsMenu').open = true`);
    await dispatchMouseClickAndWaitForRender('#functionsOnlyToggle');
    const isMenuDisabled = await executeExpression<boolean>(`document.getElementById('filteredRouteViewSelect').disabled`);
    await dispatchMouseClickAndWaitForRender('#functionsOnlyToggle');
    // Check: the toggle got the click, so the view menu was disabled.
    assert.equal(isMenuDisabled, true);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_load_filtered_route_view_source_shows_every_node', assertLoadFilteredRouteViewSourceShowsEveryNode);
    test('test_choose_filtered_route_view_sets_the_menu_value', assertChooseFilteredRouteViewSetsTheMenuValue);
    test('test_dispatch_click_with_mouse_clicks_the_element', assertDispatchClickWithMouseClicksTheElement);
    test('test_click_button_with_mouse_clicks_the_element', assertClickButtonWithMouseClicksTheElement);
}

if (import.meta.main) {
    main();
}
