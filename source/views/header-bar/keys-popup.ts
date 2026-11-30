const keysMenu = document.getElementById('keysMenu') as HTMLDetailsElement;

function closeKeysPopupOnOutsideClick(event: MouseEvent) {
    const insideKeysMenu = (event.target as HTMLElement).closest('#keysMenu');
    if (!insideKeysMenu)
        keysMenu.open = false;
}

// Runs before every other key handler, so the Escape that closes the popup does nothing else.
function closeKeysPopupOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape')
        return;
    if (!keysMenu.open)
        return;
    event.preventDefault();
    event.stopPropagation();
    keysMenu.open = false;
}

document.addEventListener('click', closeKeysPopupOnOutsideClick, true);
window.addEventListener('keydown', closeKeysPopupOnEscape, true);
