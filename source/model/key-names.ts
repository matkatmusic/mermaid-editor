function isWindowsOrLinux() {
    return /Windows|Linux/.test(navigator.userAgent);
}

// The command key is Command on a Mac, and also Ctrl on Windows and Linux.
export function isCommandKeyHeld(event: KeyboardEvent | MouseEvent) {
    if (event.metaKey)
        return true;
    if (!isWindowsOrLinux())
        return false;
    return event.ctrlKey;
}

// Takes a key text with the Mac key names and gives it the names of the user's operating system.
export function getPlatformKeyText(macKeyText: string) {
    // const isWindowsOrLinux = /Windows|Linux/.test(navigator.userAgent);
    // if (!isWindowsOrLinux)
    if (!isWindowsOrLinux())
        return macKeyText;
    return macKeyText.replaceAll('Cmd', 'Ctrl').replaceAll('Option', 'Alt');
}
