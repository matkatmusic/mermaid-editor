// The text a person sees in one block of the phone view. The arrow of a declined choice is our addition, not block text.
export function readPhoneDrawnText(nodeEl: HTMLElement) {
    if (nodeEl.hasAttribute('data-revert'))
        return nodeEl.innerText.replace(/^↺ /, '');
    return nodeEl.innerText;
}
