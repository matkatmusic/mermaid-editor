import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";

registerBrowserHooks(import.meta.url);

const DIAGRAM = 'flowchart TD\n  B_ONE["One"]';

// The tests cannot mount a network volume, so the page gets the reply that the server gives for one.
async function saveOpenedFile(path: string, replyHeaders: Record<string, string>) {
    await executeExpression(`(() => {
        const realFetch = window.fetch;
        window.fetch = async (url, options) => {
            if (options?.method !== 'PUT')
                return realFetch(url, options);
            window.fetch = realFetch;
            return new Response('OK', { headers: ${JSON.stringify(replyHeaders)} });
        };
        showOpenedFile(${JSON.stringify(path)}, ${JSON.stringify(DIAGRAM)});
    })()`);
    await executeExpression("document.getElementById('saveBtn').click()");
    await waitForExpression("document.getElementById('status').textContent.startsWith('Saved ')");
    return executeExpression<string>("document.getElementById('status').textContent");
}

test("test_a_save_to_a_network_volume_shows_the_computer_name_before_the_path", async () => {
    const status = await saveOpenedFile("/Volumes/share/diagram.mmd", { "X-Device-Name": encodeURIComponent("Matkat’s MacBook Pro") });
    assert.equal(status, "Saved Matkat’s MacBook Pro:/Volumes/share/diagram.mmd");
});

test("test_a_save_to_a_local_disk_shows_only_the_path", async () => {
    const status = await saveOpenedFile("/tmp/local-diagram.mmd", {});
    assert.equal(status, "Saved /tmp/local-diagram.mmd");
});
