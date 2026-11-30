import { walkBackCancelBtn, walkBackChoices, walkBackDialog } from '../../app/dom.ts';
import { getOneLineLabel } from '../../model/editor-parse.ts';
import type { EditorGraph } from '../../model/editor-types.ts';

export function openWalkBackDialog(graph: EditorGraph, parentIds: string[]) {
    const choiceButtons = parentIds.map((id) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'phone-choice';
        button.dataset.nodeId = id;
        // button.textContent = getOneLineLabel(graph.nodes.get(id)!.label);
        button.textContent = getOneLineLabel(graph.nodes.get(id)!.label) || id;
        return button;
    });
    walkBackChoices.replaceChildren(...choiceButtons);
    walkBackDialog.showModal();
}

function closeWalkBackDialog() {
    walkBackDialog.close();
}
walkBackCancelBtn.addEventListener('click', closeWalkBackDialog);
