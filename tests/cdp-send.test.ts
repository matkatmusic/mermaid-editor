import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { send } from "./cdp-connection.ts";

async function assertSendFailsWhenChromeRefusesTheCommand() {
    // Step: Chrome does not know the command, so the call fails with the method name and the text of the Chrome error.
    await assert.rejects(send("No.SuchMethod"), /CDP No\.SuchMethod failed: 'No\.SuchMethod' wasn't found/);
}

function registerSendTests() {
    registerBrowserHooks(import.meta.url);
    test("test_send_fails_when_chrome_refuses_the_command", assertSendFailsWhenChromeRefusesTheCommand);
}

describe("cdp send", registerSendTests);
