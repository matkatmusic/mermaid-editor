import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { dispatchMouseClickAndWaitForRender } from '../../filtered-route-view-helpers.ts';
import { getLoopSource,dispatchFilterClick, isDisabled, openDiagramFile } from './filteredRouteViewCopyHelpers.ts';

async function assertDownstreamCopyButtonIsDisabledWithNoFilter() {
    await openDiagramFile();
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    assert.equal(await isDisabled('copyDownstreamCommandBtn'), true);
    await dispatchFilterClick('B_NO');
    assert.equal(await isDisabled('copyDownstreamCommandBtn'), false);
    await dispatchMouseClickAndWaitForRender('#resetDownstreamViewBtn');
    assert.equal(await isDisabled('copyDownstreamCommandBtn'), true);
}

async function assertCopyButtonsAreDisabledForADiagramWithNoFile() {
    await openDiagramFile();
    await executeExpression('loadedPath = null');
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    assert.equal(await isDisabled('copyPathCommandBtn'), true);
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchFilterClick('B_NO');
    assert.equal(await isDisabled('copyDownstreamCommandBtn'), true);
}

async function assertDownstreamCopyButtonIsDisabledForARouteWithNoPathNumber() {
    await openDiagramFile(getLoopSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchFilterClick('B_A');
    assert.equal(await isDisabled('copyDownstreamCommandBtn'), false);
    await dispatchFilterClick('B_END');
    assert.equal(await isDisabled('copyDownstreamCommandBtn'), true);
}

function registerFilteredRouteViewCopyDisabledSuite() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_downstream_copy_button_is_disabled_with_no_filter', assertDownstreamCopyButtonIsDisabledWithNoFilter);
    test('test_copy_buttons_are_disabled_for_a_diagram_with_no_file', assertCopyButtonsAreDisabledForADiagramWithNoFile);
    test('test_downstream_copy_button_is_disabled_for_a_route_with_no_path_number', assertDownstreamCopyButtonIsDisabledForARouteWithNoPathNumber);
}

describe('filtered_route_view_copy_disabled', registerFilteredRouteViewCopyDisabledSuite);
