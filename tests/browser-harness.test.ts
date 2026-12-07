import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT, stopPageRequests } from "./browser-harness.ts";
import { executeExpression } from "./cdp.ts";

async function assertRegisterBrowserHooksOpensThePageOfTheSharedServer(): Promise<void> {
    // Step: after the hooks run, the exported port is the port of the shared server.
    assert.equal(SERVER_PORT, Number(process.env.SHARED_SERVER_PORT));
    // Step: the open page comes from that server.
    const pageOrigin = await executeExpression<string>("location.origin");
    assert.equal(pageOrigin, `http://localhost:${SERVER_PORT}`);
}

async function assertRegisterBrowserHooksLoadsTheAccountabilityDiagram(): Promise<void> {
    // Step: the setup loads the accountability diagram, so the code box holds its source.
    const codeBoxValue = await executeExpression<string>("codeBox.value");
    assert.ok(codeBoxValue.length > 0);
}

async function assertStopPageRequestsWaitsForTheOpenRequestToEnd(): Promise<void> {
    // Step: start a diagram read in the page and do not wait for it.
    await executeExpression("window.isReadEnded = false; fetch('/api/diagrams/accountability.mmd').then(() => window.isReadEnded = true); true");
    await stopPageRequests();
    // Step: the read has ended, so the server wrote its last-opened file.
    assert.equal(await executeExpression("window.isReadEnded"), true);
}

async function assertStopPageRequestsBlocksANewRequest(): Promise<void> {
    await stopPageRequests();
    // Step: a read that starts after the stop does not reach the server.
    await executeExpression("fetch('/api/diagrams/accountability.mmd'); true");
    assert.equal(await executeExpression("window.openRequestCount"), 0);
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_register_browser_hooks_opens_the_page_of_the_shared_server", assertRegisterBrowserHooksOpensThePageOfTheSharedServer);
    test("test_register_browser_hooks_loads_the_accountability_diagram", assertRegisterBrowserHooksLoadsTheAccountabilityDiagram);
    test("test_stop_page_requests_waits_for_the_open_request_to_end", assertStopPageRequestsWaitsForTheOpenRequestToEnd);
    // Keep last: the page of this file sends no request after the stop.
    test("test_stop_page_requests_blocks_a_new_request", assertStopPageRequestsBlocksANewRequest);
}

if (import.meta.main) {
    main();
}
