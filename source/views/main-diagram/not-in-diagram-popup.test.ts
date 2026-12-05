import { test, mock, beforeEach } from "bun:test";
import assert from "node:assert/strict";

const fakePopup = { hidden: true, textContent: "", style: { left: "", top: "" } };
const fakeOutputBox = { offsetLeft: 10, offsetWidth: 200, offsetTop: 20, offsetHeight: 100 };

mock.module("../../app/dom.ts", () => ({ notInDiagramPopup: fakePopup, outputBox: fakeOutputBox }));

const popup = await import("./not-in-diagram-popup.ts");

beforeEach(() => {
    popup.hideNotInDiagramPopup();
    fakePopup.textContent = "";
    fakePopup.style.left = "";
    fakePopup.style.top = "";
});

test("test_openNotInDiagramPopup_shows_reason_at_output_box_center", () => {
    // Scenario: showing the popup writes the reason, centers it on the output box, and unhides it.
    popup.openNotInDiagramPopup("comment");
    assert.equal(fakePopup.textContent, "not in diagram: comment");
    assert.equal(fakePopup.style.left, "110px");
    assert.equal(fakePopup.style.top, "70px");
    assert.equal(fakePopup.hidden, false);
});

test("test_hideNotInDiagramPopup_hides_popup", () => {
    // Scenario: hiding the popup sets it hidden again.
    popup.openNotInDiagramPopup("comment");
    popup.hideNotInDiagramPopup();
    assert.equal(fakePopup.hidden, true);
});

test("test_openNotInDiagramPopup_hides_popup_after_three_seconds", async () => {
    // Scenario: the popup hides itself after 3000 milliseconds.
    const realSetTimeout = globalThis.setTimeout;
    let scheduledDelay = -1;
    let scheduledCallback: () => void = () => {};
    globalThis.setTimeout = ((callback: () => void, delay: number) => {
        scheduledCallback = callback;
        scheduledDelay = delay;
        return 0;
    }) as unknown as typeof setTimeout;
    popup.openNotInDiagramPopup("comment");
    globalThis.setTimeout = realSetTimeout;
    assert.equal(scheduledDelay, 3000);
    assert.equal(fakePopup.hidden, false);
    scheduledCallback();
    assert.equal(fakePopup.hidden, true);
});
