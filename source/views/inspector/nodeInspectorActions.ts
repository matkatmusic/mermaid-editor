import type { EditorGraph } from '../../model/editorTypes.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getActionIcons } from './actionIcons.ts';
// import { disableRefusedButtons } from '../../actions/navigation/path-view.ts';
// import { isViewLimitingEdits } from '../../model/path-view-model.ts';
import { findViewEditRefusal } from '../../model/filteredRouteViewModel.ts';
import type { ViewEdit } from '../../model/filteredRouteViewModel.ts';

export function createInspectorActionButton(action: string, label: string, spanTwoColumns = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
    // button.textContent = label;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = `<svg viewBox="0 0 48 40" aria-hidden="true">${getActionIcons()[action]}</svg>`;
    button.classList.toggle('span-2', spanTwoColumns);
    return button;
}

function createButtonDivider() {
    const divider = document.createElement('span');
    divider.className = 'button-divider';
    divider.setAttribute('role', 'separator');
    divider.setAttribute('aria-orientation', 'vertical');
    return divider;
}

// The inspector buttons that a view can refuse; a button that is not listed is always allowed.
export class VIEW_EDIT_BY_ACTION {
    private constructor() {}
    static [action: string]: ViewEdit;
    public static 'remove': ViewEdit = 'removeNode';
    public static 'remove-disconnect-child': ViewEdit = 'removeNode';
    public static 'remove-choice': ViewEdit = 'removeNode';
    public static 'remove-choices': ViewEdit = 'removeChoices';
    public static 'add-choice': ViewEdit = 'addChoice';
    public static 'add-static-after': ViewEdit = 'addStaticAfter';
    public static 'insert-static-after': ViewEdit = 'insertStaticAfter';
    // A view hides a new block that nothing leads to.
    public static 'add-leading-static': ViewEdit = 'addStandaloneBlock';
}

function disableRefusedButtons(buttons: HTMLButtonElement[], graph: EditorGraph, nodeId: string) {
    const state = getState();
    for (const button of buttons) {
        const edit = VIEW_EDIT_BY_ACTION[button.dataset.action!];
        if (!edit)
            continue;
        const refusal = findViewEditRefusal(state.filteredRouteView, graph, edit, nodeId);
        if (!refusal)
            continue;
        button.disabled = true;
        button.title = refusal;
    }
}

// Retired inspector action row, from renderNodeInspector:
// const actions: HTMLButtonElement[] = [createInspectorActionButton('remove', 'Remove')];
// const actions: HTMLButtonElement[] = [
//   createInspectorActionButton('remove', 'Connect Parent to Child and Delete Node'),
//   createInspectorActionButton('remove-disconnect-child', 'Disconnect Child and Delete Node'),
// ];
// const actions: HTMLButtonElement[] = node.kind === 'choice'
// Task 188: the graph actions are in the right-click menu (viewport-menu.ts), so the inspector row has no action buttons.
// const actions: HTMLElement[] = node.kind === 'choice'
//   ? [createInspectorActionButton('remove-choice', 'Remove choice')]
//   : [
//     createInspectorActionButton('remove', 'Connect Parent to Child and Delete Node'),
//     createInspectorActionButton('remove-disconnect-child', 'Disconnect Child and Delete Node'),
//   ];
// actions.push(createButtonDivider());
// if (node.kind === 'question')
//   actions.push(
//     createInspectorActionButton('insert-static-before', 'insert static block before'),
//     createButtonDivider(),
//     createInspectorActionButton('remove-choices', 'Remove choices'),
//     createInspectorActionButton('insert-decision-before', 'insert Decision & leading choice before'),
//     createInspectorActionButton('add-choice', 'Add choice'),
//   );
// else if (node.kind === 'block')
//   actions.push(
//     createInspectorActionButton('insert-static-after', 'Insert static block after'),
//     createInspectorActionButton('insert-static-before', 'insert static block before'),
//     createButtonDivider(),
//     createInspectorActionButton('insert-decision-after', 'Insert decision block after'),
//     createInspectorActionButton('insert-decision-before', 'insert Decision & leading choice before'),
//     createInspectorActionButton('add-decision-after', 'add Decision block after'),
//   );
// else if (node.kind === 'choice')
//   actions.push(
//     createInspectorActionButton('insert-static-after', 'Insert static block after'),
//     createInspectorActionButton('add-static-after', 'add static block after'),
//     createButtonDivider(),
//     createInspectorActionButton('insert-decision-after', 'Insert decision block after'),
//     createInspectorActionButton('add-decision-after', 'add Decision block after'),
//   );
// // The line before Walk back.
// actions.push(createButtonDivider());
// disableRefusedButtons(actions.filter((part) => part instanceof HTMLButtonElement), graph, node.id);
// nodeInspectorActions.replaceChildren(...actions);
