declare const mermaid: import('mermaid').Mermaid;
// import { darkModeToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectBtn, darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectToggle, darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectToggle, drawer, drawerToggle, functionsOnlyToggle, lightDarkModeBtn } from '../../app/dom.ts';
import { drawer, drawerToggle, functionsOnlyToggle, lightDarkModeBtn } from '../../app/dom.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawer-open.ts';
import { state } from '../../app/state.ts';
import { getMermaidOptions, render } from '../../views/main-diagram/render.ts';
import { showViewChoices } from '../../views/header-bar/view-choices.ts';
import { saveEditorViewState } from '../file/editor-view-state.ts';

function applyFunctionsOnlyToggle() {
  state.functionsOnly = functionsOnlyToggle.checked;
  render();
}

// function applyDarkModeToggle() {
//   document.body.classList.toggle('dark', darkModeToggle.checked);
//   mermaid.initialize(getMermaidOptions());
//   render();
// }

functionsOnlyToggle.addEventListener('change', applyFunctionsOnlyToggle);
// darkModeToggle.addEventListener('change', applyDarkModeToggle);

type ThemeName = 'dark' | 'light';

const THEME_STORAGE_KEY = 'theme';

function showTheme(theme: ThemeName) {
  document.body.classList.toggle('dark', theme === 'dark');
  lightDarkModeBtn.textContent = theme;
  mermaid.initialize(getMermaidOptions());
}

function toggleTheme() {
  let theme: ThemeName = 'dark';
  if (document.body.classList.contains('dark'))
    theme = 'light';
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  showTheme(theme);
  render();
}

// A missing key means dark, which the page shows before this line runs.
if (localStorage.getItem(THEME_STORAGE_KEY) === 'light')
  showTheme('light');
lightDarkModeBtn.addEventListener('click', toggleTheme);

function toggleDrawer() {
  setDrawerOpen(drawer.classList.contains('closed'));
}
drawerToggle.addEventListener('click', toggleDrawer);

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
  state.phoneViewShown = !state.phoneViewShown;
  showViewChoices();
  saveEditorViewState();
}
document.getElementById('phoneViewBtn')!.addEventListener('click', togglePhoneView);

const drawerFontSizeSelect = document.getElementById('drawerFontSizeSelect') as HTMLSelectElement;
const inspectorFontSizeSelect = document.getElementById('inspectorFontSizeSelect') as HTMLSelectElement;

function applyDrawerFontSize() {
  state.drawerFontSizePx = Number(drawerFontSizeSelect.value);
  showViewChoices();
  saveEditorViewState();
}
drawerFontSizeSelect.addEventListener('change', applyDrawerFontSize);

function applyInspectorFontSize() {
  state.inspectorFontSizePx = Number(inspectorFontSizeSelect.value);
  showViewChoices();
  saveEditorViewState();
}
inspectorFontSizeSelect.addEventListener('change', applyInspectorFontSize);
