function getKeysMenu(): HTMLDetailsElement {
    return document.getElementById('keysMenu') as HTMLDetailsElement;
}

function closeKeysPopupOnOutsideClick(event: MouseEvent) {
    const insideKeysMenu = (event.target as HTMLElement).closest('#keysMenu');
    if (!insideKeysMenu)
        getKeysMenu().open = false;
}

// Runs before every other key handler, so the Escape that closes the popup does nothing else.
function closeKeysPopupOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape')
        return;
    const keysMenu = getKeysMenu();
    if (!keysMenu.open)
        return;
    event.preventDefault();
    event.stopPropagation();
    keysMenu.open = false;
}

export function initKeysPopup() {
    document.addEventListener('click', closeKeysPopupOnOutsideClick, true);
    window.addEventListener('keydown', closeKeysPopupOnEscape, true);
}
