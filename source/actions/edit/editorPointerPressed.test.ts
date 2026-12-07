import { test } from "node:test";
import assert from "node:assert/strict";

async function loadPointerPressedWithFakeDocument() {
    const fakeDocument = new EventTarget();
    Reflect.set(globalThis, "document", fakeDocument);
    const { getIsPointerPressed } = await import(`./editorPointerPressed.ts?fresh=${crypto.randomUUID()}`);
    return { fakeDocument, getIsPointerPressed };
}

async function assertPointerIsNotPressedBeforeAnyPress() {
    // Scenario: with no pointer event yet, the pointer counts as not pressed.
    const { getIsPointerPressed } = await loadPointerPressedWithFakeDocument();
    assert.equal(getIsPointerPressed(), false);
}

async function assertPointerIsPressedBetweenPointerdownAndPointerup() {
    // Scenario: pointerdown sets the pressed flag and pointerup clears it.  press the pointer.
    const { fakeDocument, getIsPointerPressed } = await loadPointerPressedWithFakeDocument();
    fakeDocument.dispatchEvent(new Event("pointerdown"));
    assert.equal(getIsPointerPressed(), true);
    // release the pointer.
    fakeDocument.dispatchEvent(new Event("pointerup"));
    assert.equal(getIsPointerPressed(), false);
}

function main() {
    test("test_pointer_is_not_pressed_before_any_press", assertPointerIsNotPressedBeforeAnyPress);
    test("test_pointer_is_pressed_between_pointerdown_and_pointerup", assertPointerIsPressedBetweenPointerdownAndPointerup);
}

if (import.meta.main) {
    main();
}
