import { codeBox } from '../../app/dom.ts';
import { setDrawerOpen } from './drawerOpen.ts';

function selectSourceLine(lineNumber: number) {
    const lines = codeBox.value.split('\n');
    let start = 0;
    for (let i = 0; i < lineNumber - 1; i++)
        start += lines[i].length + 1;
    setDrawerOpen(true);
    codeBox.setScrollToLine(lineNumber - 1);
    codeBox.focus();
    codeBox.setSelectionRange(start, start + lines[lineNumber - 1].length);
}

function createLineLinkButton(lineNumber: number, label: string): HTMLButtonElement {
    function selectThisLine() {
        selectSourceLine(lineNumber);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'error-line-link';
    button.dataset.line = String(lineNumber);
    button.textContent = label;
    button.addEventListener('click', selectThisLine);
    return button;
}

// Writes the message into the element, turning each "Line N" into a button.
export function renderErrorMessageWithLineLinks(element: HTMLElement, message: string) {
    const pieces: (string | HTMLButtonElement)[] = [];
    for (const part of message.split(/(Line \d+)/)) {
        const lineMatch = part.match(/^Line (\d+)$/);
        if (!lineMatch) {
            pieces.push(part);
            continue;
        }
        pieces.push(createLineLinkButton(Number(lineMatch[1]), part));
    }
    element.replaceChildren(...pieces);
}
