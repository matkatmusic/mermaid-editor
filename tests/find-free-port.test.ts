import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import { findFreePort, isPortFree } from "./find-free-port.ts";

async function assertBusyPortIsNotFree(): Promise<void> {
    // Step 1: open a server on a free port.
    const port = await findFreePort();
    const probe = createServer();
    probe.listen(port, "0.0.0.0");
    await once(probe, "listening");
    // Step 2: the port is busy, so isPortFree says false.
    assert.equal(await isPortFree(port), false);
    probe.close();
    // Step 3: after the server closes, isPortFree says true.
    await once(probe, "close");
    assert.equal(await isPortFree(port), true);
}

test("test_isPortFree_reports_a_busy_port_as_not_free", assertBusyPortIsNotFree);
