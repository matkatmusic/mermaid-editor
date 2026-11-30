import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { clickNodeWithMouse, getHighlightedNodeIds, KeyName, Modifier, pressKey } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const MAC_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const WINDOWS_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const THREE_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';

async function startOnPlatform(userAgent: string) {
    await send("Emulation.setUserAgentOverride", { userAgent });
    await resetEditorFixture();
    await setEditorSource(THREE_BLOCKS);
}

async function startAfterRemovingB(userAgent: string) {
    await startOnPlatform(userAgent);
    await clickNodeWithMouse("B_B");
    await pressKey(KeyName.Delete);
    assert.ok(!(await readEditorSource()).includes("B_B"));
}

function readEditorSource() {
    return executeExpression<string>("codeBox.value");
}

// A made click: a Mac browser turns a real Ctrl-click into a menu click.
function dispatchCtrlClick(selector: string) {
    return executeExpression(`document.querySelector('${selector}').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }))`);
}

test("test_windows_ctrl_z_undoes_the_last_edit", async () => {
    await startAfterRemovingB(WINDOWS_USER_AGENT);
    await pressKey(KeyName.Z, Modifier.Control);
    assert.ok((await readEditorSource()).includes("B_B"));
});

test("test_mac_ctrl_z_does_not_undo", async () => {
    await startAfterRemovingB(MAC_USER_AGENT);
    await pressKey(KeyName.Z, Modifier.Control);
    assert.ok(!(await readEditorSource()).includes("B_B"));
});

test("test_windows_ctrl_click_adds_a_node_to_the_selection", async () => {
    await startOnPlatform(WINDOWS_USER_AGENT);
    await clickNodeWithMouse("B_A");
    await dispatchCtrlClick('#diagram [id*="flowchart-B_C-"]');
    assert.deepEqual(await getHighlightedNodeIds(), ["B_A", "B_C"]);
});

test("test_mac_ctrl_click_does_not_add_a_node_to_the_selection", async () => {
    await startOnPlatform(MAC_USER_AGENT);
    await clickNodeWithMouse("B_A");
    await dispatchCtrlClick('#diagram [id*="flowchart-B_C-"]');
    assert.deepEqual(await getHighlightedNodeIds(), ["B_C"]);
});

test("test_windows_ctrl_click_on_an_arrow_scrolls_to_its_start_block", async () => {
    await startOnPlatform(WINDOWS_USER_AGENT);
    await executeExpression("window.scrolledIds = []; window.realScrollIntoView = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function () { scrolledIds.push(this.id); }");
    await dispatchCtrlClick('#diagram path.flowchart-link[data-id^="L_B_A_B_B"]');
    const scrolledIds = await executeExpression<string[]>("Element.prototype.scrollIntoView = realScrollIntoView; scrolledIds");
    assert.equal(scrolledIds.length, 1);
    assert.ok(scrolledIds[0]!.includes("flowchart-B_A-"), scrolledIds[0]);
});

async function pressCtrlDeleteOnB(userAgent: string) {
    await startOnPlatform(userAgent);
    await clickNodeWithMouse("B_B");
    await pressKey(KeyName.Delete, Modifier.Control);
    await executeExpression("editorActionPromise");
    return readEditorSource();
}

test("test_mac_ctrl_delete_connects_the_parent_to_the_child_like_delete_alone", async () => {
    const source = await pressCtrlDeleteOnB(MAC_USER_AGENT);
    assert.ok(!source.includes("B_B"));
    assert.ok(source.includes("B_A --> B_C"));
});

test("test_windows_ctrl_delete_disconnects_the_child", async () => {
    const source = await pressCtrlDeleteOnB(WINDOWS_USER_AGENT);
    assert.ok(!source.includes("B_B"));
    assert.ok(!source.includes("B_A --> B_C"));
});

for (const [name, keyName] of [["s_saves", KeyName.S], ["f_finds", KeyName.F], ["plus_zooms_in", KeyName.Equal], ["minus_zooms_out", KeyName.Minus]] as const) {
    test(`test_windows_ctrl_${name}_in_the_app`, async () => {
        await startOnPlatform(WINDOWS_USER_AGENT);
        await executeExpression("document.addEventListener('keydown', (event) => window.isKeyTaken = event.defaultPrevented, { once: true })");
        await pressKey(keyName, Modifier.Control);
        assert.equal(await executeExpression("isKeyTaken"), true);
    });
}
