import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture } from '../../../tests/editor-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_initViewToggleListeners_theme_button_switches_dark_class_and_label', async () => {
    // Scenario: the page starts dark; one click on the theme button turns dark off and shows "light" on the button.
    await resetEditorFixture();
    await executeExpression("localStorage.removeItem('theme'); document.body.classList.add('dark')");
    await executeExpression("document.getElementById('lightDarkModeBtn').click()");
    assert.equal(await executeExpression("document.body.classList.contains('dark')"), false);
    assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').textContent"), 'light');
    assert.equal(await executeExpression("localStorage.getItem('theme')"), 'light');
});

test('test_initViewToggleListeners_phone_view_button_flips_pressed_state', async () => {
    // Scenario: a click on the phone view button flips its aria-pressed value.
    await resetEditorFixture();
    const before = await executeExpression("document.getElementById('phoneViewBtn').getAttribute('aria-pressed')");
    await executeExpression("document.getElementById('phoneViewBtn').click()");
    const after = await executeExpression("document.getElementById('phoneViewBtn').getAttribute('aria-pressed')");
    assert.notEqual(after, before);
});

test('test_initViewToggleListeners_drawer_font_size_select_sets_drawer_font_size_variable', async () => {
    // Scenario: choosing a new drawer font size sets the --drawer-font-size variable to that size.
    await resetEditorFixture();
    await executeExpression("(() => { const select = document.getElementById('drawerFontSizeSelect'); select.value = '16'; select.dispatchEvent(new Event('change')); })()");
    assert.equal(await executeExpression("document.documentElement.style.getPropertyValue('--drawer-font-size')"), '16px');
});

test('test_initViewToggleListeners_inspector_font_size_select_sets_inspector_font_size_variable', async () => {
    // Scenario: choosing a new inspector font size sets the --inspector-font-size variable to that size.
    await resetEditorFixture();
    await executeExpression("(() => { const select = document.getElementById('inspectorFontSizeSelect'); select.value = '16'; select.dispatchEvent(new Event('change')); })()");
    assert.equal(await executeExpression("document.documentElement.style.getPropertyValue('--inspector-font-size')"), '16px');
});
