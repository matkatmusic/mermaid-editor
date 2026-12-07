// The text a person sees in one block. A declined choice's arrow is our addition.
export function readPhoneDrawnText(nodeEl: HTMLElement) {
    const isRevertNode = nodeEl.hasAttribute('data-revert');
    if (isRevertNode)
        return nodeEl.innerText.replace(/^↺ /, '');
    // A block and a decision keep their text in a span.
    const textEl = nodeEl.querySelector<HTMLElement>(':scope > span');
    if (textEl)
        return textEl.innerText;
    return nodeEl.innerText;
}
