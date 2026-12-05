// The text a person sees in one block. The level badge is ours, not block text.
export function readMainDrawnText(nodeEl: Element) {
    const labelText = nodeEl.querySelector<HTMLElement>('.nodeLabel')!.innerText;
    const badge = nodeEl.querySelector<HTMLElement>('.level-badge');
    if (!badge)
        return labelText;
    return labelText.slice(badge.innerText.length).replace(/^\n/, '');
}
