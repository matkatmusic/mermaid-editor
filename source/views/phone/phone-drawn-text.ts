// The text a person sees in one block of the phone view. The arrow of a declined choice is our addition, not block text.
export function readPhoneDrawnText(nodeEl: HTMLElement) {
    if (nodeEl.hasAttribute('data-revert'))
        return nodeEl.innerText.replace(/^↺ /, '');
    // A block and a decision keep their text in a span; the node name row above it is our addition too.
    const textEl = nodeEl.querySelector<HTMLElement>(':scope > span');
    if (textEl)
        return textEl.innerText;
    return nodeEl.innerText;
}
