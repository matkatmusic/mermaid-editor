import { test, mock } from "bun:test";
import assert from "node:assert/strict";

class FakeInspectorNoticeHolder {
    private static readonly instance: FakeInspectorNoticeHolder = new FakeInspectorNoticeHolder();
    public readonly fakeInspectorNotice = { textContent: "", hidden: true };

    private constructor() {}

    public static getInstance(): FakeInspectorNoticeHolder {
        return FakeInspectorNoticeHolder.instance;
    }
}

function createFakeDomModule() {
    return { inspectorNotice: FakeInspectorNoticeHolder.getInstance().fakeInspectorNotice };
}

async function loadNoticeModuleWithFakeDom() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    return await import("./nodeInspectorNotice.ts");
}

function waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function assertNoticeShowsAtOnceThenHidesAfterFourSeconds() {
    // Scenario: a notice shows at once and hides by itself.  Step: show the notice.
    const nodeInspectorNotice = await loadNoticeModuleWithFakeDom();
    const fakeInspectorNotice = FakeInspectorNoticeHolder.getInstance().fakeInspectorNotice;
    nodeInspectorNotice.renderInspectorNotice("Fix it");
    // Step: the notice has the text and is visible at once.
    assert.equal(fakeInspectorNotice.textContent, "Fix it");
    assert.equal(fakeInspectorNotice.hidden, false);
    // Step: after 4.2 seconds the notice is hidden.
    await waitMilliseconds(4200);
    assert.equal(fakeInspectorNotice.hidden, true);
}

async function assertSecondCallRestartsTheHideTimer() {
    // Scenario: a second call restarts the four second timer.
    // Step: show a notice, wait 2.5 seconds, show a notice again.
    const nodeInspectorNotice = await loadNoticeModuleWithFakeDom();
    const fakeInspectorNotice = FakeInspectorNoticeHolder.getInstance().fakeInspectorNotice;
    nodeInspectorNotice.renderInspectorNotice("First");
    await waitMilliseconds(2500);
    nodeInspectorNotice.renderInspectorNotice("Second");
    // Step: after 2 more seconds the first timer would have fired. The notice stays.
    await waitMilliseconds(2000);
    assert.equal(fakeInspectorNotice.hidden, false);
    assert.equal(fakeInspectorNotice.textContent, "Second");
    // Step: after 2.2 more seconds the second timer fires. The notice is hidden.
    await waitMilliseconds(2200);
    assert.equal(fakeInspectorNotice.hidden, true);
}

test("test_renderInspectorNotice_shows_text_then_hides_it_after_four_seconds", assertNoticeShowsAtOnceThenHidesAfterFourSeconds);
test("test_renderInspectorNotice_second_call_cancels_the_first_hide_timer", assertSecondCallRestartsTheHideTimer, 10000);
