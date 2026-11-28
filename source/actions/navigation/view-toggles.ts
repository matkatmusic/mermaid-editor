declare const mermaid: import('mermaid').Mermaid;
// import { darkModeToggle, functionsOnlyToggle } from '../../app/dom.ts';
import { darkModeToggle, drawer, drawerToggle, functionsOnlyToggle } from '../../app/dom.ts';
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
