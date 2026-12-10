import { copyFilePathBtn, currentFileName, decisionCounter, statusBox } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';

export function writeDecisionCounter(current: number, total: number) {
    decisionCounter.textContent = `${current} / ${total}`;
}


class StatusClearTimer {
    private static readonly instance: StatusClearTimer = new StatusClearTimer();
    public handle: ReturnType<typeof setTimeout> | undefined = undefined;

    private constructor() {}

    public static getInstance(): StatusClearTimer {
        return StatusClearTimer.instance;
    }
}

export function setStatus(text: string) {
    statusBox.textContent = text;
    function clearStatusIfUnchanged() {
        if (statusBox.textContent === text)
            statusBox.textContent = '';
    }
    // The timer of an older, equal message must not remove this one.
    const statusClearTimer = StatusClearTimer.getInstance();
    clearTimeout(statusClearTimer.handle);
    statusClearTimer.handle = setTimeout(clearStatusIfUnchanged, 2000);
}

export async function loadList() {
    const state = getState();
    currentFileName.textContent = state.currentName ?? state.loadedPath?.split('/').pop() ?? '';
    currentFileName.title = state.loadedPath ?? '';
    copyFilePathBtn.hidden = !state.loadedPath;
}
