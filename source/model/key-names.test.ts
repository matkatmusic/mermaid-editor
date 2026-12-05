import { test } from "node:test";
import assert from "node:assert/strict";
import { getPlatformKeyText, isCommandKeyHeld } from "./key-names.ts";

function setUserAgent(userAgent: string): void {
    Object.defineProperty(globalThis, "navigator", { value: { userAgent }, configurable: true });
}

function assertMacKeepsMacKeyNames(): void {
    setUserAgent("Macintosh");
    assert.equal(getPlatformKeyText("Cmd+Option+K"), "Cmd+Option+K");
}
test("test_mac_keeps_the_mac_key_names", assertMacKeepsMacKeyNames);

function assertWindowsAndLinuxGetOwnKeyNames(): void {
    for (const userAgent of ["Windows NT 10.0", "X11; Linux x86_64"]) {
        setUserAgent(userAgent);
        assert.equal(getPlatformKeyText("Cmd+Option+K"), "Ctrl+Alt+K", userAgent);
    }
}
test("test_windows_and_linux_swap_cmd_for_ctrl_and_option_for_alt", assertWindowsAndLinuxGetOwnKeyNames);

function assertMetaKeyCountsOnEveryPlatform(): void {
    for (const userAgent of ["Macintosh", "Windows NT 10.0"]) {
        setUserAgent(userAgent);
        assert.equal(isCommandKeyHeld({ metaKey: true, ctrlKey: false } as KeyboardEvent), true, userAgent);
    }
}
test("test_meta_key_counts_as_the_command_key_on_every_platform", assertMetaKeyCountsOnEveryPlatform);

function assertCtrlKeyCountsOnlyOnWindowsAndLinux(): void {
    const ctrlEvent = { metaKey: false, ctrlKey: true } as KeyboardEvent;
    setUserAgent("Macintosh");
    assert.equal(isCommandKeyHeld(ctrlEvent), false);
    setUserAgent("Linux");
    assert.equal(isCommandKeyHeld(ctrlEvent), true);
}
test("test_ctrl_key_counts_as_the_command_key_only_on_windows_and_linux", assertCtrlKeyCountsOnlyOnWindowsAndLinux);
