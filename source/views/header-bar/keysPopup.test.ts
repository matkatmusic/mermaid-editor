import { test } from "bun:test";
import assert from "node:assert/strict";
import { initKeysPopup } from "./keysPopup.ts";

interface KeysPopupFixture {
    fakeKeysMenu: { open: boolean };
    documentListeners: Record<string, Function>;
    windowListeners: Record<string, Function>;
    [Symbol.dispose](): void;
}

function createFakeDocument(fakeKeysMenu: { open: boolean }, documentListeners: Record<string, Function>) {
    return {
        getElementById: () => fakeKeysMenu,
        addEventListener: (name: string, handler: Function) => {
            documentListeners[name] = handler;
        },
    };
}

function createFakeWindow(windowListeners: Record<string, Function>) {
    return {
        addEventListener: (name: string, handler: Function) => {
            windowListeners[name] = handler;
        },
    };
}

function installFakeGlobals(fakeKeysMenu: { open: boolean }, documentListeners: Record<string, Function>, windowListeners: Record<string, Function>): () => void {
    const globals = globalThis as unknown as Record<string, unknown>;
    const savedDocument = globals.document;
    const savedWindow = globals.window;
    globals.document = createFakeDocument(fakeKeysMenu, documentListeners);
    globals.window = createFakeWindow(windowListeners);
    function restoreGlobals() {
        globals.document = savedDocument;
        globals.window = savedWindow;
    }
    return restoreGlobals;
}

function createKeysPopupFixture(): KeysPopupFixture {
    const fakeKeysMenu = { open: true };
    const documentListeners: Record<string, Function> = {};
    const windowListeners: Record<string, Function> = {};
    const restoreGlobals = installFakeGlobals(fakeKeysMenu, documentListeners, windowListeners);
    initKeysPopup();
    return { fakeKeysMenu, documentListeners, windowListeners, [Symbol.dispose]: restoreGlobals };
}

function createFakeEscapeEvent(key: string) {
    const calls = { preventDefault: 0, stopPropagation: 0 };
    const event = {
        key,
        preventDefault: () => {
            calls.preventDefault++;
        },
        stopPropagation: () => {
            calls.stopPropagation++;
        },
    };
    return { event, calls };
}

function assertMenuClosesOnClickOutside(): void {
    // Scenario: a click outside the keys menu closes the open menu.
    using fixture = createKeysPopupFixture();
    const outsideClick = { target: { closest: () => null } };
    fixture.documentListeners.click(outsideClick);
    assert.equal(fixture.fakeKeysMenu.open, false);
}

function assertMenuStaysOpenOnClickInside(): void {
    // Scenario: a click inside the keys menu leaves the menu open.
    using fixture = createKeysPopupFixture();
    const insideClick = { target: { closest: () => ({}) } };
    fixture.documentListeners.click(insideClick);
    assert.equal(fixture.fakeKeysMenu.open, true);
}

function assertEscapeClosesMenuAndStopsEvent(): void {
    // Scenario: Escape closes the open menu and stops other key handlers.
    using fixture = createKeysPopupFixture();
    const { event, calls } = createFakeEscapeEvent("Escape");
    fixture.windowListeners.keydown(event);
    assert.equal(fixture.fakeKeysMenu.open, false);
    assert.equal(calls.preventDefault, 1);
    assert.equal(calls.stopPropagation, 1);
}

function assertEscapeIsIgnoredWhenMenuIsClosed(): void {
    // Scenario: Escape with a closed menu does not stop the event.
    using fixture = createKeysPopupFixture();
    fixture.fakeKeysMenu.open = false;
    const { event, calls } = createFakeEscapeEvent("Escape");
    fixture.windowListeners.keydown(event);
    assert.equal(calls.preventDefault, 0);
    assert.equal(calls.stopPropagation, 0);
}

function assertOtherKeysAreIgnored(): void {
    // Scenario: a key other than Escape leaves the menu open.
    using fixture = createKeysPopupFixture();
    const { event, calls } = createFakeEscapeEvent("a");
    fixture.windowListeners.keydown(event);
    assert.equal(fixture.fakeKeysMenu.open, true);
    assert.equal(calls.stopPropagation, 0);
}

test("test_initKeysPopup_closes_menu_on_click_outside", assertMenuClosesOnClickOutside);
test("test_initKeysPopup_keeps_menu_open_on_click_inside", assertMenuStaysOpenOnClickInside);
test("test_initKeysPopup_closes_menu_and_stops_event_on_escape", assertEscapeClosesMenuAndStopsEvent);
test("test_initKeysPopup_ignores_escape_when_menu_is_closed", assertEscapeIsIgnoredWhenMenuIsClosed);
test("test_initKeysPopup_ignores_other_keys", assertOtherKeysAreIgnored);
