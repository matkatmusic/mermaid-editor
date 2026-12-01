// import { addDecisionBlockMenuBtn, addStaticBlockMenuBtn, outputBox, viewportMenu } from '../../app/dom.ts';
import { outputBox, viewportMenu } from '../../app/dom.ts';
// import { appendEditorAction } from '../../actions/edit/editor-actions.ts';
// import { addStandaloneDecisionBlock, addStandaloneStaticBlock } from '../../actions/edit/editor-add-standalone.ts';
import '../../actions/edit/editor-add-standalone.ts';
import { refuseEditInFilteredRouteView } from '../../actions/navigation/filtered-route-view.ts';

function openViewportMenu(event: MouseEvent) {
  event.preventDefault();
  if (refuseEditInFilteredRouteView('addStandaloneBlock', null))
    return;
  viewportMenu.style.left = event.clientX + 'px';
  viewportMenu.style.top = event.clientY + 'px';
  viewportMenu.hidden = false;
}

function closeViewportMenu() {
  viewportMenu.hidden = true;
}

function closeViewportMenuOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape')
    closeViewportMenu();
}

outputBox.addEventListener('contextmenu', openViewportMenu);
document.addEventListener('click', closeViewportMenu);
document.addEventListener('keydown', closeViewportMenuOnEscape);
