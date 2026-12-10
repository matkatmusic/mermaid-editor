import type { EditorGraph } from '../../model/editorTypes.ts';
import { getState } from '../../app/state.ts';
import { getActionIcons } from './actionIcons.ts';
import { findViewEditRefusal } from '../../model/filteredRouteViewModel.ts';
import type { ViewEdit } from '../../model/filteredRouteViewModel.ts';

export function createInspectorActionButton(action: string, label: string, spanTwoColumns = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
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
    public static 'convert-to-leading-static': ViewEdit = 'addStandaloneBlock';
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
