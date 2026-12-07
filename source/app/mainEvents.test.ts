import { test } from "node:test";
import assert from "node:assert/strict";

async function test_importing_main_events_registers_no_exports_and_does_not_throw() {
    const mainEventsModule = await import("./mainEvents.ts");
    assert.deepEqual(Object.keys(mainEventsModule), []);
}

test("importing mainEvents registers no exports and does not throw", test_importing_main_events_registers_no_exports_and_does_not_throw);
