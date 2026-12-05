import { test } from "node:test";
import assert from "node:assert/strict";
import { getOutputPointerHeld, setOutputPointerHoldUntilPointerIsUp } from "./output-pointer-hold.ts";

function createFakeDocumentListeners(): Map<string, () => void> {
    const listeners = new Map<string, () => void>();
    globalThis.document = {
        addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
    } as unknown as Document;
    return listeners;
}

async function assertHoldLastsUntilPointerUp(): Promise<void> {
    // Scenario: the hold lasts from pointerdown until the task after pointerup.
    const previousDocument = globalThis.document;
    const listeners = createFakeDocumentListeners();
    assert.equal(getOutputPointerHeld(), null);
    setOutputPointerHoldUntilPointerIsUp();
    globalThis.document = previousDocument;
    const held = getOutputPointerHeld();
    assert.ok(held instanceof Promise);
    listeners.get("pointerup")!();
    assert.ok(getOutputPointerHeld() !== null);
    await held;
    assert.equal(getOutputPointerHeld(), null);
}

test("test_setOutputPointerHoldUntilPointerIsUp_holds_until_pointerup_and_then_releases", assertHoldLastsUntilPointerUp);
