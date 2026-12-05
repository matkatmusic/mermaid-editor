import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import { findFreePort } from "./find-free-port.ts";
import { launchServerAndChrome } from "./start-server-and-chrome.ts";

async function assertStartServerAndChromeRefusesBusyServerPort() {
    // Step 1: open a server on a free port so that port is busy.
    const busyPort = await findFreePort();
    const probe = createServer();
    probe.listen(busyPort, "0.0.0.0");
    await once(probe, "listening");
    // Step 2: ask for a start on the busy port: it fails before it starts any server or Chrome.
    const freePort = await findFreePort();
    await assert.rejects(launchServerAndChrome(busyPort, freePort), new RegExp(`SERVER_PORT ${busyPort} is busy`));
    probe.close();
}

test("test_startServerAndChrome_refuses_a_busy_server_port", assertStartServerAndChromeRefusesBusyServerPort);
