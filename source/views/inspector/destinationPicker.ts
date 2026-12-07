import { destinationInput, destinationList, destinationSelect } from '../../app/dom.ts';

function getHighlightedDestinationIndex(): number {
    return Number(destinationList.dataset.highlightedIndex ?? -1);
}

function setHighlightedDestinationIndex(index: number) {
    destinationList.dataset.highlightedIndex = String(index);
}

function closeDestinationList() {
    destinationList.hidden = true;
    destinationInput.setAttribute('aria-expanded', 'false');
    setHighlightedDestinationIndex(-1);
}

function setDestinationInputFromSelection() {
    closeDestinationList();
    destinationInput.value = destinationSelect.selectedOptions[0]?.text ?? '';
}

function buildDestinationItem(option: HTMLOptionElement): HTMLElement {
    const item = document.createElement('div');
    item.setAttribute('role', 'option');
    item.className = 'destination-option';
    item.dataset.value = option.value;
    item.textContent = option.text;
    return item;
}

function renderDestinationOptionsMatching(query: string) {
    const lowerCaseQuery = query.toLowerCase();
    const items: HTMLElement[] = [];
    for (const option of destinationSelect.options) {
        // The option text holds the node text and the node id, so one test covers both.
        const isMatch = option.text.toLowerCase().includes(lowerCaseQuery);
        if (isMatch)
            items.push(buildDestinationItem(option));
    }
    destinationList.replaceChildren(...items);
    setHighlightedDestinationIndex(-1);
    destinationList.hidden = false;
    destinationInput.setAttribute('aria-expanded', 'true');
}

function markHighlightedDestinationItem(index: number) {
    const items = [...destinationList.children];
    const highlightedIndex = Math.min(Math.max(index, 0), items.length - 1);
    setHighlightedDestinationIndex(highlightedIndex);
    for (const [itemIndex, item] of items.entries()) {
        const isHighlighted = itemIndex === highlightedIndex;
        item.setAttribute('aria-selected', String(isHighlighted));
    }
    items[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
}

function applyPickedDestination(value: string) {
    closeDestinationList();
    destinationSelect.value = value;
    destinationSelect.dispatchEvent(new Event('change', { bubbles: true }));
}

function openDestinationListOnClick() {
    if (!destinationList.hidden)
        return;
    destinationInput.select();
    renderDestinationOptionsMatching('');
}

function filterDestinationListOnTyping() {
    renderDestinationOptionsMatching(destinationInput.value);
}

function closeDestinationListOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape')
        setDestinationInputFromSelection();
}

function moveDestinationHighlightDownOnArrowDown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown')
        return;
    event.preventDefault();
    if (destinationList.hidden)
        renderDestinationOptionsMatching('');
    markHighlightedDestinationItem(getHighlightedDestinationIndex() + 1);
}

function moveDestinationHighlightUpOnArrowUp(event: KeyboardEvent) {
    if (event.key !== 'ArrowUp')
        return;
    event.preventDefault();
    markHighlightedDestinationItem(getHighlightedDestinationIndex() - 1);
}

function applyHighlightedDestinationOnEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter')
        return;
    const item = destinationList.children[getHighlightedDestinationIndex()] as HTMLElement | undefined;
    if (!item)
        return;
    event.preventDefault();
    applyPickedDestination(item.dataset.value!);
}

function dispatchDestinationKeyDown(event: KeyboardEvent) {
    closeDestinationListOnEscape(event);
    moveDestinationHighlightDownOnArrowDown(event);
    moveDestinationHighlightUpOnArrowUp(event);
    applyHighlightedDestinationOnEnter(event);
}

function applyDestinationOnItemClick(event: MouseEvent) {
    const item = (event.target as HTMLElement).closest<HTMLElement>('.destination-option');
    if (!item)
        return;
    applyPickedDestination(item.dataset.value!);
}

function blockDestinationListMouseDown(event: MouseEvent) {
    event.preventDefault();
}

function closeDestinationListOnOutsideMouseDown(event: MouseEvent) {
    if (destinationList.hidden)
        return;
    const isInsidePicker = (event.target as HTMLElement).closest('#destinationRow');
    if (isInsidePicker)
        return;
    setDestinationInputFromSelection();
}

function attachDestinationPickerListenersOnce() {
    if (destinationInput.dataset.listenersAttached)
        return;
    destinationInput.dataset.listenersAttached = 'true';
    destinationInput.addEventListener('click', openDestinationListOnClick);
    destinationInput.addEventListener('input', filterDestinationListOnTyping);
    destinationInput.addEventListener('keydown', dispatchDestinationKeyDown);
    destinationList.addEventListener('mousedown', blockDestinationListMouseDown);
    destinationList.addEventListener('click', applyDestinationOnItemClick);
    document.addEventListener('mousedown', closeDestinationListOnOutsideMouseDown);
}

export function initDestinationInputFromSelection() {
    attachDestinationPickerListenersOnce();
    setDestinationInputFromSelection();
}
