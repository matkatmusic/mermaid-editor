import { notInDiagramPopup, outputBox } from '../../app/dom.ts';
import type { NotInDiagramReason } from '../../model/not-in-diagram-reason.ts';

class NotInDiagramPopupTimer {
    private static instance: NotInDiagramPopupTimer | null = null;
    public popupHideTimer: ReturnType<typeof setTimeout> | undefined = undefined;

    private constructor() {}

    public static getInstance(): NotInDiagramPopupTimer {
        if (NotInDiagramPopupTimer.instance === null) {
            NotInDiagramPopupTimer.instance = new NotInDiagramPopupTimer();
        }
        return NotInDiagramPopupTimer.instance;
    }
}

export function hideNotInDiagramPopup() {
    clearTimeout(NotInDiagramPopupTimer.getInstance().popupHideTimer);
    notInDiagramPopup.hidden = true;
}

export function openNotInDiagramPopup(reason: NotInDiagramReason) {
    hideNotInDiagramPopup();
    notInDiagramPopup.textContent = `not in diagram: ${reason}`;
    // Reading the box size makes the browser apply "hidden" first, so the pulse starts again.
    notInDiagramPopup.style.left = `${outputBox.offsetLeft + outputBox.offsetWidth / 2}px`;
    notInDiagramPopup.style.top = `${outputBox.offsetTop + outputBox.offsetHeight / 2}px`;
    notInDiagramPopup.hidden = false;
    NotInDiagramPopupTimer.getInstance().popupHideTimer = setTimeout(hideNotInDiagramPopup, 3000);
}
