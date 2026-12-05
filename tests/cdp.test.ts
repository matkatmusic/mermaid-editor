import { test } from "node:test";
import assert from "node:assert/strict";
import { waitMilliseconds } from "./cdp-connection.ts";
import { waitForPort } from "./cdp-waits.ts";

async function test_wait_milliseconds_waits_at_least_the_given_milliseconds() {
    const start = Date.now();
    await waitMilliseconds(50);
    assert.ok(Date.now() - start >= 45);
}

async function test_wait_for_port_throws_when_nothing_listens_on_the_port() {
    await assert.rejects(waitForPort(1, 300), /port 1 did not open within 300ms/);
}

test("test_wait_milliseconds_waits_at_least_the_given_milliseconds", test_wait_milliseconds_waits_at_least_the_given_milliseconds);

test("test_wait_for_port_throws_when_nothing_listens_on_the_port", test_wait_for_port_throws_when_nothing_listens_on_the_port);
