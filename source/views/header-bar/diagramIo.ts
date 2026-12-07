// import { currentFileName, decisionCounter, selectBox, statusBox } from '../../app/dom.ts';
import { copyFilePathBtn, currentFileName, decisionCounter, statusBox } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';

export function writeDecisionCounter(current: number, total: number) {
    decisionCounter.textContent = `${current} / ${total}`;
}

// let statusClearTimer: ReturnType<typeof setTimeout>;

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
        // statusBox.textContent = state.loadedPath ?? '';
            statusBox.textContent = '';
    }
    // setTimeout(clearStatusIfUnchanged, 2000);
    // The timer of an older, equal message must not remove this one.
    const statusClearTimer = StatusClearTimer.getInstance();
    clearTimeout(statusClearTimer.handle);
    statusClearTimer.handle = setTimeout(clearStatusIfUnchanged, 2000);
}

export async function loadList() {
    const state = getState();
    // currentFileName.textContent = state.currentName ?? '';
    currentFileName.textContent = state.currentName ?? state.loadedPath?.split('/').pop() ?? '';
    currentFileName.title = state.loadedPath ?? '';
    copyFilePathBtn.hidden = !state.loadedPath;
    // const listResponse = await fetch('/api/diagrams');
    // // const names = await listResponse.json();
    // const names: string[] = await listResponse.json();
    // selectBox.innerHTML = '<option value="" disabled ' + (state.currentName ? '' : 'selected') + '>Diagrams</option>';
    // for (const name of names) {
    //   const option = document.createElement('option');
    //   option.value = name;
    //   option.textContent = name;
    //   if (name === state.currentName)
    //     option.selected = true;
    //   selectBox.appendChild(option);
    // }
}
