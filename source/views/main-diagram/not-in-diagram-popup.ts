import { notInDiagramPopup, outputBox } from '../../app/dom.ts';
import type { NotInDiagramReason } from '../../model/source-search.ts';

let popupHideTimer: ReturnType<typeof setTimeout> | undefined;

export function hideNotInDiagramPopup() {
    clearTimeout(popupHideTimer);
    notInDiagramPopup.hidden = true;
}

export function showNotInDiagramPopup(reason: NotInDiagramReason) {
    hideNotInDiagramPopup();
    notInDiagramPopup.textContent = `not in diagram: ${reason}`;
    // Reading the box size makes the browser apply "hidden" first, so the pulse starts again.
    notInDiagramPopup.style.left = `${outputBox.offsetLeft + outputBox.offsetWidth / 2}px`;
    notInDiagramPopup.style.top = `${outputBox.offsetTop + outputBox.offsetHeight / 2}px`;
    notInDiagramPopup.hidden = false;
    popupHideTimer = setTimeout(hideNotInDiagramPopup, 3000);
}
