import { walkBackCancelBtn, walkBackChoices, walkBackDialog } from '../../app/dom.ts';
import { getOneLineLabel } from '../../model/editor-label-text.ts';
import type { EditorGraph } from '../../model/editor-types.ts';

function closeWalkBackDialog() {
    walkBackDialog.close();
}

function createWalkBackChoiceButton(graph: EditorGraph, id: string) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'phone-choice';
    button.dataset.nodeId = id;
    // button.textContent = getOneLineLabel(graph.nodes.get(id)!.label);
    // button.textContent = getOneLineLabel(graph.nodes.get(id)!.label) || id;
    const labelText = getOneLineLabel(graph.nodes.get(id)!.label);
    button.textContent = id;
    if (labelText) {
        button.textContent = labelText;
    }
    return button;
}

export function openWalkBackDialog(graph: EditorGraph, parentIds: string[]) {
    const choiceButtons: HTMLButtonElement[] = [];
    for (const id of parentIds) {
        choiceButtons.push(createWalkBackChoiceButton(graph, id));
    }
    walkBackChoices.replaceChildren(...choiceButtons);
    // Adding the same function twice is ignored, so each open keeps one cancel listener.
    walkBackCancelBtn.addEventListener('click', closeWalkBackDialog);
    walkBackDialog.showModal();
}
