import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../path-view-helpers.ts";
import { clickNodeWithMouse, Modifier } from "../../real-input.ts";

registerBrowserHooks(import.meta.url);

const NODES = [
    "flowchart TD",
    '  B_A["A"]',
    '  B_B["B"]',
    '  B_C["C"]',
    '  B_P["P"]',
];
const CHAIN = [...NODES, '  B_A -- "go" --> B_B', "  B_B --> B_C"];
const DETACHED = [...NODES, '  B_A -- "go" --> B_C', "  B_B --> B_C"];

async function startWithSelection(lines: string[], firstId: string, ...moreIds: string[]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: lines.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await clickNodeWithMouse(firstId);
    for (const id of moreIds)
        await clickNodeWithMouse(id, Modifier.Meta);
}

async function clickAndWait(selector: string) {
    await dispatchClickWithMouse(selector);
    await executeExpression("editorActionPromise");
}

function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

function readButton(id: string) {
    return executeExpression<[boolean, boolean, string]>(`(() => { const button = document.getElementById('${id}'); return [button.checkVisibility({ visibilityProperty: true }), button.disabled, button.title]; })()`);
}

function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}

for (const ids of [["B_A", "B_B", "B_C"], ["B_C", "B_A", "B_B"]] as const) {
    test(`test_detach_takes_the_middle_node_out_of_the_chain_selected_${ids.join("_")}`, async () => {
        const [firstId, ...moreIds] = ids;
        await startWithSelection(CHAIN, firstId, ...moreIds);
        const lengthBefore = await readHistoryLength();
        await clickAndWait("#multiDetachBtn");
        assert.deepEqual(await readBodyLines(), DETACHED);
        assert.equal(await readHistoryLength(), lengthBefore + 1);
        assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), ids.join("\n"));
    });
}

test("test_detach_writes_the_arrows_of_one_chain_line_on_two_lines", async () => {
    await startWithSelection([...NODES, "  B_A --> B_B --> B_C"], "B_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), [...NODES, "  B_A --> B_C", "  B_B --> B_C"]);
});

test("test_detach_keeps_the_other_arrows_of_a_decision", async () => {
    const lines = [...NODES, '  Q_A{"A?"}', "  Q_A --> B_B", "  Q_A --> B_P", "  B_B --> B_C"];
    await startWithSelection(lines, "Q_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), [...NODES, '  Q_A{"A?"}', "  Q_A --> B_C", "  Q_A --> B_P", "  B_B --> B_C"]);
});

test("test_one_undo_takes_a_detach_back", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), DETACHED);
    await clickAndWait("#editorUndoBtn");
    assert.deepEqual(await readBodyLines(), CHAIN);
});

test("test_two_fast_pushes_of_the_detach_button_are_one_step", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    await executeExpression("multiDetachBtn.click(); multiDetachBtn.click(); editorActionPromise");
    assert.deepEqual(await readBodyLines(), DETACHED);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

test("test_the_detach_button_tells_which_node_it_takes_out", async () => {
    await startWithSelection(CHAIN, "B_C", "B_B", "B_A");
    assert.deepEqual(await readButton("multiDetachBtn"), [true, false, "Detach: take B_B out of the chain B_A --> B_B --> B_C"]);
});

const CHAIN_REFUSAL = "Detach needs 3 nodes in one chain: A --> B --> C";
for (const [name, lines, ids, refusal] of [
    ["two_nodes", CHAIN, ["B_A", "B_B"], "Detach needs exactly 3 selected nodes"],
    ["three_nodes_with_no_chain", CHAIN, ["B_A", "B_B", "B_P"], CHAIN_REFUSAL],
    ["a_chain_that_closes_to_a_ring", [...CHAIN, "  B_C --> B_A"], ["B_A", "B_B", "B_C"], CHAIN_REFUSAL],
    ["a_choice", [...NODES, '  Q_CHOICE_A_YES["Yes"]', "  Q_CHOICE_A_YES --> B_B", "  B_B --> B_C"], ["Q_CHOICE_A_YES", "B_B", "B_C"], "Detach does not work with a choice"],
] as const) {
    test(`test_the_detach_button_is_off_for_${name}`, async () => {
        const [firstId, ...moreIds] = ids;
        await startWithSelection([...lines], firstId, ...moreIds);
        assert.deepEqual(await readButton("multiDetachBtn"), [true, true, refusal]);
    });
}
