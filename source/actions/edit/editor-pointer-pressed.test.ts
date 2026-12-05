import { test } from "node:test";
import assert from "node:assert/strict";

const fakeDocument = new EventTarget();
(globalThis as any).document = fakeDocument;
const { getIsPointerPressed } = await import("./editor-pointer-pressed.ts");

test('test_pointer_is_not_pressed_before_any_press', () => {
    // Scenario: with no pointer event yet, the pointer counts as not pressed.
    assert.equal(getIsPointerPressed(), false);
});

test('test_pointer_is_pressed_between_pointerdown_and_pointerup', () => {
    // Scenario: pointerdown sets the pressed flag and pointerup clears it.  press the pointer.
    fakeDocument.dispatchEvent(new Event('pointerdown'));
    assert.equal(getIsPointerPressed(), true);
    // release the pointer.
    fakeDocument.dispatchEvent(new Event('pointerup'));
    assert.equal(getIsPointerPressed(), false);
});
