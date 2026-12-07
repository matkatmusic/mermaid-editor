import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { loadFilteredRouteViewSource, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { executeExpression } from '../../cdp.ts';
import { getFirstPathNodeIds, getHiddenDetailSource, assertViewIsOff, readProperty, readText, replaceSourceAndRender, enableOnePathViewForSource } from './filteredRouteViewOnePathHelpers.ts';

async function assertTurnViewOnShowsTheFirstPath() {
    await enableOnePathViewForSource();
    assert.deepEqual(await readShownNodeIds(), getFirstPathNodeIds());
}

async function assertAssertViewIsOffPassesBeforeTheViewIsTurnedOn() {
    // The test before this one left the view on.
    await loadFilteredRouteViewSource(getHiddenDetailSource());
    await assertViewIsOff();
}

async function assertReadPropertyReadsTheHiddenFlagOfTheControls() {
    await enableOnePathViewForSource();
    assert.equal(await readProperty('filteredRouteViewControls', 'hidden'), false);
}

async function assertReadTextReadsTheTrimmedTextOfAnElement() {
    await enableOnePathViewForSource();
    const text = await readText('filteredRouteViewSelect');
    assert.equal(text, text.trim());
}

async function assertReplaceSourceAndRenderChangesTheSource() {
    await enableOnePathViewForSource();
    await replaceSourceAndRender('hidden note', 'changed note');
    // The source editor is the page value "codeBox"; no element has that id.
    assert.equal(await executeExpression('codeBox.value'), getHiddenDetailSource().replace('hidden note', 'changed note'));
}

function registerFilteredRouteViewOnePathHelpersTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_turn_view_on_shows_the_first_path', assertTurnViewOnShowsTheFirstPath);
    test('test_assert_view_is_off_passes_before_the_view_is_turned_on', assertAssertViewIsOffPassesBeforeTheViewIsTurnedOn);
    test('test_read_property_reads_the_hidden_flag_of_the_controls', assertReadPropertyReadsTheHiddenFlagOfTheControls);
    test('test_read_text_reads_the_trimmed_text_of_an_element', assertReadTextReadsTheTrimmedTextOfAnElement);
    test('test_replace_source_and_render_changes_the_source', assertReplaceSourceAndRenderChangesTheSource);
}

describe('filtered route view one path helpers', registerFilteredRouteViewOnePathHelpersTests);
