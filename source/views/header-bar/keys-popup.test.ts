import { test, beforeEach, afterEach } from "bun:test";
import assert from "node:assert/strict";
import { initKeysPopup } from "./keys-popup.ts";

const fakeKeysMenu = { open: false };
const documentListeners: Record<string, Function> = {};
const windowListeners: Record<string, Function> = {};
const globals = globalThis as any;
const savedDocument = globals.document;
const savedWindow = globals.window;

beforeEach(() => {
    fakeKeysMenu.open = true;
    globals.document = {
        getElementById: () => fakeKeysMenu,
        addEventListener: (name: string, handler: Function) => {
            documentListeners[name] = handler;
        },
    };
    globals.window = {
        addEventListener: (name: string, handler: Function) => {
            windowListeners[name] = handler;
        },
    };
    initKeysPopup();
});

afterEach(() => {
    globals.document = savedDocument;
    globals.window = savedWindow;
});

function makeFakeEscapeEvent(key: string) {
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

test("test_initKeysPopup_closes_menu_on_click_outside", () => {
    // Scenario: a click outside the keys menu closes the open menu.
    const outsideClick = { target: { closest: () => null } };
    documentListeners.click(outsideClick);
    assert.equal(fakeKeysMenu.open, false);
});

test("test_initKeysPopup_keeps_menu_open_on_click_inside", () => {
    // Scenario: a click inside the keys menu leaves the menu open.
    const insideClick = { target: { closest: () => ({}) } };
    documentListeners.click(insideClick);
    assert.equal(fakeKeysMenu.open, true);
});

test("test_initKeysPopup_closes_menu_and_stops_event_on_escape", () => {
    // Scenario: Escape closes the open menu and stops other key handlers.
    const { event, calls } = makeFakeEscapeEvent("Escape");
    windowListeners.keydown(event);
    assert.equal(fakeKeysMenu.open, false);
    assert.equal(calls.preventDefault, 1);
    assert.equal(calls.stopPropagation, 1);
});

test("test_initKeysPopup_ignores_escape_when_menu_is_closed", () => {
    // Scenario: Escape with a closed menu does not stop the event.
    fakeKeysMenu.open = false;
    const { event, calls } = makeFakeEscapeEvent("Escape");
    windowListeners.keydown(event);
    assert.equal(calls.preventDefault, 0);
    assert.equal(calls.stopPropagation, 0);
});

test("test_initKeysPopup_ignores_other_keys", () => {
    // Scenario: a key other than Escape leaves the menu open.
    const { event, calls } = makeFakeEscapeEvent("a");
    windowListeners.keydown(event);
    assert.equal(fakeKeysMenu.open, true);
    assert.equal(calls.stopPropagation, 0);
});
