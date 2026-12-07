import { expect, test } from "bun:test";
import { formatProcessCountMessage } from "./global-browser-setup.ts";

function test_format_process_count_message_lists_each_server_and_chrome(): void {
    // Scenario: the message names the rule, then one line per found server and Chrome.
    const foundProcesses = { servers: new Map([[11, "server-a"]]), chromes: new Map([[22, "chrome-b"]]) };
    const message = formatProcessCountMessage(foundProcesses);
    expect(message).toBe("The test run must start exactly 1 server and 1 Chrome. Found processes:\n11 server-a\n22 chrome-b");
}

test("test_format_process_count_message_lists_each_server_and_chrome", test_format_process_count_message_lists_each_server_and_chrome);
