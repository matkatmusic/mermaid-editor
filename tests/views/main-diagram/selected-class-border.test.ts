import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const CLASSED_DIAGRAM = [
    "flowchart TD",
    '  B_PLAIN["Class only"]',
    '  %% ==props==: {"blockId":"B_LEVEL","level":2}',
    '  B_LEVEL["Class and level 2"]',
    '  Q_ASK{"Ask?"}',
    '  Q_CHOICE_ASK_YES["Yes"]',
    '  Q_CHOICE_ASK_NO["No"]',
    '  B_END["End"]',
    "  subgraph SG_group [Group]",
    "    B_END",
    "  end",
    "  B_PLAIN --> B_LEVEL --> Q_ASK",
    "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
    "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    "  classDef Green fill:#ffffff,stroke:#6da26f,stroke-width:2px",
    "  class B_PLAIN,B_LEVEL,Q_ASK,Q_CHOICE_ASK_YES,SG_group Green",
    "",
].join("\n");

const CLASS_STROKE = "rgb(109, 162, 111)";

async function openClassedDiagram() {
    await resetEditorFixture();
    await executeExpression(`showOpenedFile('/tmp/selected-class-border.mmd', ${JSON.stringify(CLASSED_DIAGRAM)})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_PLAIN-\"]') !== null");
    await selectEditorNode(null);
}

function readNodeBorder(nodeId: string) {
    return executeExpression<string>(`(() => {
        const style = getComputedStyle(document.querySelector('#diagram [id*="flowchart-${nodeId}-"]').querySelector('rect, path, polygon'));
        return style.stroke + ' ' + style.strokeWidth;
    })()`);
}

function readSubgraphBorder() {
    return executeExpression<string>(`(() => {
        const style = getComputedStyle(document.querySelector('#diagram g.cluster[id$="-SG_group"] > rect'));
        return style.stroke + ' ' + style.strokeWidth;
    })()`);
}

function buildSelectionBorder() {
    return executeExpression<string>(`(() => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--select-stroke)';
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color + ' 4px';
    })()`);
}

async function commandClickNode(nodeId: string) {
    await executeExpression(`document.querySelector('#diagram [id*="flowchart-${nodeId}-"]').dispatchEvent(new MouseEvent('click', { bubbles: true, metaKey: true }))`);
}

for (const [kindName, nodeId, unselectedWidth] of [["block", "B_PLAIN", "2px"], ["level_block", "B_LEVEL", "3px"], ["decision", "Q_ASK", "2px"], ["choice", "Q_CHOICE_ASK_YES", "2px"]]) {
    test(`test_a_selected_${kindName}_with_a_class_gets_the_selection_border`, async () => {
        await openClassedDiagram();
        await selectEditorNode(nodeId);
        assert.equal(await readNodeBorder(nodeId), await buildSelectionBorder());
    });

    test(`test_the_class_border_of_a_${kindName}_comes_back_when_the_selection_goes_away`, async () => {
        await openClassedDiagram();
        await selectEditorNode(nodeId);
        await selectEditorNode(null);
        assert.equal(await readNodeBorder(nodeId), `${CLASS_STROKE} ${unselectedWidth}`);
    });
}

test("test_a_selected_subgraph_with_a_class_gets_the_selection_border", async () => {
    await openClassedDiagram();
    await executeExpression("window.selectEditorNode(null, 'SG_group')");
    assert.equal(await readSubgraphBorder(), await buildSelectionBorder());
});

test("test_the_class_border_of_a_subgraph_comes_back_when_the_selection_goes_away", async () => {
    await openClassedDiagram();
    await executeExpression("window.selectEditorNode(null, 'SG_group')");
    await selectEditorNode(null);
    assert.equal(await readSubgraphBorder(), `${CLASS_STROKE} 2px`);
});

test("test_each_command_clicked_block_with_a_class_gets_the_selection_border", async () => {
    await openClassedDiagram();
    await commandClickNode("B_PLAIN");
    await commandClickNode("B_LEVEL");
    const selectionBorder = await buildSelectionBorder();
    assert.equal(await readNodeBorder("B_PLAIN"), selectionBorder);
    assert.equal(await readNodeBorder("B_LEVEL"), selectionBorder);
});
