// Takes a key text with the Mac key names and gives it the names of the user's operating system.
export function getPlatformKeyText(macKeyText: string) {
    const isWindowsOrLinux = /Windows|Linux/.test(navigator.userAgent);
    if (!isWindowsOrLinux)
        return macKeyText;
    return macKeyText.replaceAll('Cmd', 'Ctrl').replaceAll('Option', 'Alt');
}
