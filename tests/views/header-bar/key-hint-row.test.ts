import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForFunction } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { clickNodeWithMouse, Modifier } from "../../real-input.ts";

registerBrowserHooks(import.meta.url);

const WINDOWS_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const HINTS_WITHOUT_LINK = [
    "Click node: Show in Single Node inspector",
    "Cmd-click: add Node to selected blocks list",
    "Delete: Connect Parent To Child and Delete Node",
    "Cmd Delete: Disconnect Child and Delete Node",
];
// const LINK_HINT = "Shift-Click: link the two Nodes";

async function startWithNoSelection(windowWidth = 1500) {
    await send("Emulation.setDeviceMetricsOverride", { width: windowWidth, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
}

async function readShownHints() {
    // return JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#keyHintRow span')].filter((hint) => hint.checkVisibility()).map((hint) => hint.textContent))")) as string[];
    // Each item is one direct child span: its key part and its description part are spans inside it.
    return JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#keyHintRow > span')].filter((hint) => hint.checkVisibility()).map((hint) => hint.textContent))")) as string[];
}

for (const theme of ["light", "dark"] as const) {
    test(`test_each_hint_shows_its_key_command_and_its_description_in_two_colors_in_the_${theme}_theme`, async () => {
        await startWithNoSelection();
        await executeExpression(`document.body.classList.toggle('dark', ${theme === "dark"})`);
        const hints = await executeExpression<[string, string, boolean][]>(`[...document.querySelectorAll('#keyHintRow > span')].map((hint) => {
            const [key, action] = hint.children;
            return [key.textContent, action.textContent, getComputedStyle(key).color !== getComputedStyle(action).color];
        })`);
        assert.deepEqual(hints, HINTS_WITHOUT_LINK.map((hint) => {
            const [key, action] = hint.split(": ");
            return [`${key}:`, action, true];
        }));
    });
}

test("test_the_hint_row_lies_directly_under_the_header_with_the_full_window_width", async () => {
    await startWithNoSelection();
    const places = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const row = document.getElementById('keyHintRow').getBoundingClientRect();
        const header = document.getElementById('header').getBoundingClientRect();
        return { gap: row.top - header.bottom, left: row.left, width: row.width };
    })())`));
    assert.deepEqual(places, { gap: 0, left: 0, width: 1500 });
});

test("test_the_hint_row_shows_the_hints_in_order_without_the_link_hint", async () => {
    await startWithNoSelection();
    assert.deepEqual(await readShownHints(), HINTS_WITHOUT_LINK);
});

// Disabled: Shift-click linking is off, so the row has no link hint.
// test("test_two_selected_blocks_show_the_link_hint_in_third_place", async () => {
//     await startWithNoSelection();
//     await clickNodeWithMouse("B_Start");
//     await clickNodeWithMouse("B_LetGo", Modifier.Meta);
//     assert.deepEqual(await readShownHints(), [...HINTS_WITHOUT_LINK.slice(0, 2), LINK_HINT, ...HINTS_WITHOUT_LINK.slice(2)]);
// });

test("test_two_selected_blocks_show_no_link_hint", async () => {
    await startWithNoSelection();
    await clickNodeWithMouse("B_Start");
    await clickNodeWithMouse("B_LetGo", Modifier.Meta);
    assert.deepEqual(await readShownHints(), HINTS_WITHOUT_LINK);
});

test("test_three_selected_blocks_hide_the_link_hint", async () => {
    await startWithNoSelection();
    await clickNodeWithMouse("B_Start");
    await clickNodeWithMouse("B_LetGo", Modifier.Meta);
    await clickNodeWithMouse("B_HaveConvo", Modifier.Meta);
    assert.deepEqual(await readShownHints(), HINTS_WITHOUT_LINK);
});

test("test_the_hint_row_has_the_font_of_the_file_name", async () => {
    await startWithNoSelection();
    const fonts = JSON.parse(await executeExpression<string>("JSON.stringify([document.querySelector('#keyHintRow span'), document.getElementById('currentFileName')].map((element) => [getComputedStyle(element).fontFamily, getComputedStyle(element).fontSize]))"));
    assert.deepEqual(fonts[0], fonts[1]);
});

test("test_the_hints_stay_on_one_line_in_a_narrow_window", async () => {
    await startWithNoSelection(600);
    // const lines = await executeExpression<number>("new Set([...document.querySelectorAll('#keyHintRow span')].filter((hint) => hint.checkVisibility()).map((hint) => hint.getBoundingClientRect().top)).size");
    const lines = await executeExpression<number>("new Set([...document.querySelectorAll('#keyHintRow > span')].filter((hint) => hint.checkVisibility()).map((hint) => hint.getBoundingClientRect().top)).size");
    assert.equal(lines, 1);
    assert.equal(await executeExpression("document.documentElement.scrollWidth"), 600);
});

test("test_the_diagram_view_the_minimap_the_badge_the_drawer_and_the_phone_view_start_below_the_hint_row", async () => {
    await startWithNoSelection();
    await clickNodeWithMouse("B_Start");
    await clickNodeWithMouse("B_LetGo", Modifier.Meta);
    const higherParts = await executeExpression<string>(`(() => {
        const rowBottom = document.getElementById('keyHintRow').getBoundingClientRect().bottom;
        const ids = ['output', 'minimap', 'multiSelectBadge', 'drawer', 'phoneWorkspace'];
        return JSON.stringify(ids.filter((id) => document.getElementById(id).checkVisibility()).filter((id) => document.getElementById(id).getBoundingClientRect().top < rowBottom));
    })()`);
    assert.equal(higherParts, "[]");
});

test("test_windows_shows_ctrl_in_the_hint_row", async () => {
    await send("Emulation.setUserAgentOverride", { userAgent: WINDOWS_USER_AGENT });
    await send("Page.navigate", { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction("loadDiagram");
    const hints = await readShownHints();
    assert.deepEqual([hints[1], hints[3]], ["Ctrl-click: add Node to selected blocks list", "Ctrl Delete: Disconnect Child and Delete Node"]);
});
