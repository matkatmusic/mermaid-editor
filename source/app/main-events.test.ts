import { test } from "node:test";
import assert from "node:assert/strict";

test("importing main-events registers no exports and does not throw", async () => {
    const mainEventsModule = await import("./main-events.ts");
    assert.deepEqual(Object.keys(mainEventsModule), []);
});
