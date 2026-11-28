declare const mermaid: import('mermaid').Mermaid;
// import { darkModeToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
// import { copyIdOnSelectBtn, darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
import { copyIdOnSelectToggle, darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawer-open.ts';
import { state } from '../../app/state.ts';
import { getMermaidOptions, render } from '../../views/main-diagram/render.ts';

function applyFunctionsOnlyToggle() {
  state.functionsOnly = functionsOnlyToggle.checked;
  render();
}

function applyDarkModeToggle() {
  document.body.classList.toggle('dark', darkModeToggle.checked);
  mermaid.initialize(getMermaidOptions());
  render();
}

functionsOnlyToggle.addEventListener('change', applyFunctionsOnlyToggle);
darkModeToggle.addEventListener('change', applyDarkModeToggle);

function toggleDrawer() {
  setDrawerOpen(drawer.classList.contains('closed'));
}
drawerToggle.addEventListener('click', toggleDrawer);

const COPY_ID_STORAGE_KEY = 'copyIdOnSelect';
// A missing key means on.
// copyIdOnSelectBtn.setAttribute('aria-pressed', String(localStorage.getItem(COPY_ID_STORAGE_KEY) !== 'false'));
copyIdOnSelectToggle.checked = localStorage.getItem(COPY_ID_STORAGE_KEY) !== 'false';

// function toggleCopyIdOnSelect() {
//   const isOn = copyIdOnSelectBtn.getAttribute('aria-pressed') !== 'true';
//   copyIdOnSelectBtn.setAttribute('aria-pressed', String(isOn));
//   localStorage.setItem(COPY_ID_STORAGE_KEY, String(isOn));
// }
// copyIdOnSelectBtn.addEventListener('click', toggleCopyIdOnSelect);
function storeCopyIdOnSelectToggle() {
  localStorage.setItem(COPY_ID_STORAGE_KEY, String(copyIdOnSelectToggle.checked));
}
copyIdOnSelectToggle.addEventListener('change', storeCopyIdOnSelectToggle);
