// The text a person sees in one block of the main diagram. The level badge is our addition, not block text.
export function readMainDrawnText(nodeEl: Element) {
    const labelText = nodeEl.querySelector<HTMLElement>('.nodeLabel')!.innerText;
    const badge = nodeEl.querySelector<HTMLElement>('.level-badge');
    if (!badge)
        return labelText;
    return labelText.slice(badge.innerText.length).replace(/^\n/, '');
}
