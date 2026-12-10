import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface ScheduledTimeouts {
    delays: number[];
    callbacks: (() => void)[];
}

function createFakePopup() {
    return { hidden: true, textContent: "", style: { left: "", top: "" } };
}

function createFakeOutputBox() {
    return { offsetLeft: 10, offsetWidth: 200, offsetTop: 20, offsetHeight: 100 };
}

function createFakeDomModule(fakePopup: ReturnType<typeof createFakePopup>) {
    return { notInDiagramPopup: fakePopup, outputBox: createFakeOutputBox() };
}

async function loadPopupWithFakes() {
    const fakePopup = createFakePopup();
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakePopup));
    const popup = await import(`./notInDiagramPopup.ts?fresh=${crypto.randomUUID()}`);
    return { fakePopup, popup };
}

function scheduleFakeTimeout(scheduled: ScheduledTimeouts, callback: () => void, delay: number) {
    scheduled.callbacks.push(callback);
    scheduled.delays.push(delay);
    return 0;
}

async function assertOpenShowsReasonAtOutputBoxCenter() {
    // Scenario: showing the popup writes the reason, centers it on the output box, and unhides it.
    const { fakePopup, popup } = await loadPopupWithFakes();
    popup.openNotInDiagramPopup("comment");
    assert.equal(fakePopup.textContent, "not in diagram: comment");
    assert.equal(fakePopup.style.left, "110px");
    assert.equal(fakePopup.style.top, "70px");
    assert.equal(fakePopup.hidden, false);
}

async function assertHideHidesPopup() {
    // Scenario: hiding the popup sets it hidden again.
    const { fakePopup, popup } = await loadPopupWithFakes();
    popup.openNotInDiagramPopup("comment");
    popup.hideNotInDiagramPopup();
    assert.equal(fakePopup.hidden, true);
}

async function assertOpenHidesPopupAfterThreeSeconds() {
    // Scenario: the popup hides itself after 3000 milliseconds.
    const { fakePopup, popup } = await loadPopupWithFakes();
    const realSetTimeout = globalThis.setTimeout;
    const scheduled: ScheduledTimeouts = { delays: [], callbacks: [] };
    globalThis.setTimeout = scheduleFakeTimeout.bind(null, scheduled) as unknown as typeof setTimeout;
    popup.openNotInDiagramPopup("comment");
    globalThis.setTimeout = realSetTimeout;
    assert.deepEqual(scheduled.delays, [3000]);
    assert.equal(fakePopup.hidden, false);
    for (const callback of scheduled.callbacks)
        callback();
    assert.equal(fakePopup.hidden, true);
}

test("test_openNotInDiagramPopup_shows_reason_at_output_box_center", assertOpenShowsReasonAtOutputBoxCenter);
test("test_hideNotInDiagramPopup_hides_popup", assertHideHidesPopup);
test("test_openNotInDiagramPopup_hides_popup_after_three_seconds", assertOpenHidesPopupAfterThreeSeconds);
