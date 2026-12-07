import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture } from '../../../tests/editor-helpers.ts';

async function test_assertThemeButtonSwitchesDarkClassAndLabel(): Promise<void> {
    // Scenario: the page starts dark; one theme button click turns dark off.
    await resetEditorFixture();
    await executeExpression("localStorage.removeItem('theme'); document.body.classList.add('dark')");
    await executeExpression("document.getElementById('lightDarkModeBtn').click()");
    assert.equal(await executeExpression("document.body.classList.contains('dark')"), false);
    assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').textContent"), 'light');
    assert.equal(await executeExpression("localStorage.getItem('theme')"), 'light');
    // All test files share this browser, so the stored choice must not stay.
    await executeExpression("localStorage.removeItem('theme')");
}

async function test_assertPhoneViewButtonFlipsPressedState(): Promise<void> {
    // Scenario: a click on the phone view button flips its aria-pressed value.
    await resetEditorFixture();
    const before = await executeExpression("document.getElementById('phoneViewBtn').getAttribute('aria-pressed')");
    await executeExpression("document.getElementById('phoneViewBtn').click()");
    const after = await executeExpression("document.getElementById('phoneViewBtn').getAttribute('aria-pressed')");
    assert.notEqual(after, before);
}

async function test_assertDrawerFontSizeSelectSetsDrawerFontSizeVariable(): Promise<void> {
    // Scenario: choosing a new drawer font size sets the --drawer-font-size variable to that size.
    await resetEditorFixture();
    await executeExpression("(() => { const select = document.getElementById('drawerFontSizeSelect'); select.value = '16'; select.dispatchEvent(new Event('change')); })()");
    assert.equal(await executeExpression("document.documentElement.style.getPropertyValue('--drawer-font-size')"), '16px');
}

async function test_assertInspectorFontSizeSelectSetsInspectorFontSizeVariable(): Promise<void> {
    // Scenario: choosing a new inspector font size sets the --inspector-font-size variable to that size.
    await resetEditorFixture();
    await executeExpression("(() => { const select = document.getElementById('inspectorFontSizeSelect'); select.value = '16'; select.dispatchEvent(new Event('change')); })()");
    assert.equal(await executeExpression("document.documentElement.style.getPropertyValue('--inspector-font-size')"), '16px');
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_initViewToggleListeners_theme_button_switches_dark_class_and_label', test_assertThemeButtonSwitchesDarkClassAndLabel);
    test('test_initViewToggleListeners_phone_view_button_flips_pressed_state', test_assertPhoneViewButtonFlipsPressedState);
    test('test_initViewToggleListeners_drawer_font_size_select_sets_drawer_font_size_variable', test_assertDrawerFontSizeSelectSetsDrawerFontSizeVariable);
    test('test_initViewToggleListeners_inspector_font_size_select_sets_inspector_font_size_variable', test_assertInspectorFontSizeSelectSetsInspectorFontSizeVariable);
}

if (import.meta.main) {
    main();
}
