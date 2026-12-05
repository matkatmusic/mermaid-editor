import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture } from '../../../tests/editor-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_initMainZoomListeners_zoom_in_button_raises_zoom_by_one_step', async () => {
    // Scenario: a click on the zoom in button changes the zoom level text from 100% to 110%.
    await resetEditorFixture();
    await executeExpression("document.getElementById('zoomInBtn').click()");
    assert.equal(await executeExpression("document.getElementById('zoomLevel').textContent"), '110%');
});

test('test_initMainZoomListeners_zoom_out_button_lowers_zoom_by_one_step', async () => {
    // Scenario: a click on the zoom out button changes the zoom level text from 100% to 90%.
    await resetEditorFixture();
    await executeExpression("document.getElementById('zoomOutBtn').click()");
    assert.equal(await executeExpression("document.getElementById('zoomLevel').textContent"), '90%');
});

test('test_initMainZoomListeners_zoom_reset_button_returns_zoom_to_100_percent', async () => {
    // Scenario: after a zoom in click, a click on the reset button shows 100% again.
    await resetEditorFixture();
    await executeExpression("document.getElementById('zoomInBtn').click()");
    await executeExpression("document.getElementById('zoomResetBtn').click()");
    assert.equal(await executeExpression("document.getElementById('zoomLevel').textContent"), '100%');
});
