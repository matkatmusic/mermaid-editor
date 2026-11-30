import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForFunction } from "../../cdp.ts";

registerBrowserHooks(import.meta.url);

const MAC_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const WINDOWS_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const LINUX_USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

async function loadPageWithUserAgent(userAgent: string) {
    await send("Emulation.setUserAgentOverride", { userAgent });
    await executeExpression("window.isOldPage = true");
    await send("Page.navigate", { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction("loadDiagram");
}

// Every text that the page shows: the text of each element and each tooltip.
function readPageTexts() {
    return executeExpression<string>("[document.body.textContent, ...[...document.querySelectorAll('[title]')].map((element) => element.title)].join('\\n')");
}

function readFirstKeyCommand() {
    return executeExpression<string>("document.querySelector('#keysPopup td').textContent");
}

for (const [system, userAgent] of [["windows", WINDOWS_USER_AGENT], ["linux", LINUX_USER_AGENT]] as const) {
    test(`test_${system}_shows_ctrl_in_place_of_cmd`, async () => {
        await loadPageWithUserAgent(userAgent);
        assert.equal(await readFirstKeyCommand(), "Ctrl + S");
    });

    test(`test_${system}_shows_alt_in_place_of_option`, async () => {
        await loadPageWithUserAgent(userAgent);
        const popupText = await executeExpression<string>("document.getElementById('keysPopup').textContent");
        assert.ok(popupText.includes("Shift + Alt + Up or Down arrow"), popupText);
    });

    test(`test_${system}_shows_no_mac_key_name_in_any_page_text`, async () => {
        await loadPageWithUserAgent(userAgent);
        // No word boundary: the text of one table cell touches the text of the next one.
        assert.deepEqual((await readPageTexts()).match(/Cmd|Option \+/g), null);
    });
}

test("test_mac_shows_cmd", async () => {
    await loadPageWithUserAgent(MAC_USER_AGENT);
    assert.equal(await readFirstKeyCommand(), "Cmd + S");
});
