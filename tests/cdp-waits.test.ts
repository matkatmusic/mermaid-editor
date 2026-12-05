import { test } from "node:test";
import assert from "node:assert/strict";
import { waitForPort } from "./cdp-waits.ts";

function createOkResponse() {
    return new Response("ok");
}

async function assertWaitForPortReturnsWhenServerListens() {
    // Step: a server listens on a free port.
    const server = Bun.serve({ port: 0, fetch: createOkResponse });
    // Step: the wait returns without an error.
    await waitForPort(server.port!, 1000);
    await server.stop(true);
}

async function assertWaitForPortThrowsAfterTimeout() {
    // Step: a server takes a free port, then stops, so nothing listens on that port.
    const server = Bun.serve({ port: 0, fetch: createOkResponse });
    const closedPort = server.port!;
    await server.stop(true);
    // Step: the wait fails and its error names the port.
    await assert.rejects(waitForPort(closedPort, 300), new RegExp(`port ${closedPort} did not open within 300ms`));
}

test("test_waitForPort_returns_when_a_server_listens_on_the_port", assertWaitForPortReturnsWhenServerListens);

test("test_waitForPort_throws_with_the_port_after_the_timeout", assertWaitForPortThrowsAfterTimeout);
