// declare const mermaid: import('mermaid').Mermaid;
// import { darkModeToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectBtn, darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectToggle, darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectToggle, drawer, drawerToggle, functionsOnlyToggle, lightDarkModeBtn } from '../../app/dom.ts';
import { drawer, drawerToggle, functionsOnlyToggle, lightDarkModeBtn } from '../../app/dom.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawerOpen.ts';
// import { state } from '../../app/state.ts';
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

// function applyDarkModeToggle() {
//   document.body.classList.toggle('dark', darkModeToggle.checked);
//   mermaid.initialize(getMermaidOptions());
//   render();
// }

// darkModeToggle.addEventListener('change', applyDarkModeToggle);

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

// const COPY_ID_STORAGE_KEY = 'copyIdOnSelect';
// A missing key means on.
// copyIdOnSelectBtn.setAttribute('aria-pressed', String(localStorage.getItem(COPY_ID_STORAGE_KEY) !== 'false'));
// copyIdOnSelectToggle.checked = localStorage.getItem(COPY_ID_STORAGE_KEY) !== 'false';

// function toggleCopyIdOnSelect() {
//   const isOn = copyIdOnSelectBtn.getAttribute('aria-pressed') !== 'true';
//   copyIdOnSelectBtn.setAttribute('aria-pressed', String(isOn));
//   localStorage.setItem(COPY_ID_STORAGE_KEY, String(isOn));
// }
// copyIdOnSelectBtn.addEventListener('click', toggleCopyIdOnSelect);
// function storeCopyIdOnSelectToggle() {
//   localStorage.setItem(COPY_ID_STORAGE_KEY, String(copyIdOnSelectToggle.checked));
// }
// copyIdOnSelectToggle.addEventListener('change', storeCopyIdOnSelectToggle);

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
// initViewToggleListeners();
