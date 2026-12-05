import { test } from "node:test";
import assert from "node:assert/strict";
import { findFreePort } from "./find-free-port.ts";
import { once } from "node:events";
import { createServer } from "node:net";

async function assert_findFreePortReturnsPortThatCanBeOpened() {
    // Step 1: ask for a free port.
    const port = await findFreePort();
    // Step 2: open a server on that port.
    const probe = createServer();
    probe.listen(port);
    await once(probe, "listening");
    // Step 3: the server listens, so close it.
    assert.ok(probe.listening);
    probe.close();
}

test("test_findFreePort_returns_a_port_that_can_be_opened", assert_findFreePortReturnsPortThatCanBeOpened);
