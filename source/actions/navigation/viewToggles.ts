// declare const mermaid: import('mermaid').Mermaid;
import { drawer, drawerToggle, functionsOnlyToggle, lightDarkModeBtn } from '../../app/dom.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawerOpen.ts';
import { getState } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
import { getMermaidOptions } from '../../views/main-diagram/mermaidOptions.ts';
import { renderViewChoices } from '../../views/header-bar/viewChoices.ts';
import { saveEditorViewState } from '../file/editorViewState.ts';

function applyFunctionsOnlyToggle() {
    const state = getState();
    state.functionsOnly = functionsOnlyToggle.checked;
    render();
}



type ThemeName = 'dark' | 'light';

function getThemeStorageKey() {
    return 'theme';
}

function getMermaid() {
    return (globalThis as unknown as { mermaid: import('mermaid').Mermaid }).mermaid;
}

function applyTheme(theme: ThemeName) {
    document.body.classList.toggle('dark', theme === 'dark');
    lightDarkModeBtn.textContent = theme;
    getMermaid().initialize(getMermaidOptions());
}

function toggleTheme() {
    let theme: ThemeName = 'dark';
    const isDarkNow = document.body.classList.contains('dark');
    if (isDarkNow)
        theme = 'light';
    localStorage.setItem(getThemeStorageKey(), theme);
    applyTheme(theme);
    render();
}

function toggleDrawer() {
    setDrawerOpen(drawer.classList.contains('closed'));
}



function togglePhoneView() {
    const state = getState();
    state.phoneViewShown = !state.phoneViewShown;
    renderViewChoices();
    saveEditorViewState();
}

function applyDrawerFontSize() {
    const drawerFontSizeSelect = document.getElementById('drawerFontSizeSelect') as HTMLSelectElement;
    const state = getState();
    state.drawerFontSizePx = Number(drawerFontSizeSelect.value);
    renderViewChoices();
    saveEditorViewState();
}

function applyInspectorFontSize() {
    const inspectorFontSizeSelect = document.getElementById('inspectorFontSizeSelect') as HTMLSelectElement;
    const state = getState();
    state.inspectorFontSizePx = Number(inspectorFontSizeSelect.value);
    renderViewChoices();
    saveEditorViewState();
}

export function initViewToggleListeners() {
    functionsOnlyToggle.addEventListener('change', applyFunctionsOnlyToggle);
    // A missing key means dark, which the page shows before this line runs.
    const storedTheme = localStorage.getItem(getThemeStorageKey());
    if (storedTheme === 'light')
        applyTheme('light');
    lightDarkModeBtn.addEventListener('click', toggleTheme);
    drawerToggle.addEventListener('click', toggleDrawer);
    document.getElementById('phoneViewBtn')!.addEventListener('click', togglePhoneView);
    document.getElementById('drawerFontSizeSelect')!.addEventListener('change', applyDrawerFontSize);
    document.getElementById('inspectorFontSizeSelect')!.addEventListener('change', applyInspectorFontSize);
}
