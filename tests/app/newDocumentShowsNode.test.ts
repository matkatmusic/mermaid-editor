import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../cdp.ts";
import { executeAndWaitForRender, executeExpression } from "../cdp.ts";
// import { openEditorDrawer, resetEditorFixture } from "../editor-helpers.ts";
import { openEditorDrawer, resetEditorFixture, stopTypingBurst } from "../editor-helpers.ts";

function executeNewButtonClickExpression() {
    return executeExpression("document.getElementById('newBtn').click()");
}

async function executeNewButtonClickAfterReset() {
    await resetEditorFixture();
    // await executeExpression("document.getElementById('newBtn').click()");
    // await waitMilliseconds(1000);
    await executeAndWaitForRender(executeNewButtonClickExpression);
}

async function assertNewDocumentRendersItsNodeWithoutAnError() {
    await executeNewButtonClickAfterReset();
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await executeExpression("errorLog.textContent"), "");
    assert.equal(await executeExpression("document.querySelectorAll('#diagram g.node').length"), 1);
}

interface MeasuredBox { left: number; right: number; top: number; bottom: number }
interface MeasuredNodeAndVisibleArea { node: MeasuredBox; visible: MeasuredBox }

async function measureNodeAndVisibleArea(): Promise<MeasuredNodeAndVisibleArea> {
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const output = document.getElementById('output');
        const outputRect = output.getBoundingClientRect();
        const rect = document.querySelector('#diagram g.node').getBoundingClientRect();
        return { node: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }, visible: { left: outputRect.left + output.clientLeft, right: outputRect.left + output.clientLeft + output.clientWidth, top: outputRect.top + output.clientTop, bottom: outputRect.top + output.clientTop + output.clientHeight } };
    })())`));
}

async function assertNewDocumentNodeIsInsideTheVisibleOutputArea() {
    await executeNewButtonClickAfterReset();
    const measured = await measureNodeAndVisibleArea();
    const nodeIsRightOfVisibleLeft = measured.node.left >= measured.visible.left;
    const nodeIsLeftOfVisibleRight = measured.node.right <= measured.visible.right;
    const nodeIsInsideHorizontally = nodeIsRightOfVisibleLeft && nodeIsLeftOfVisibleRight;
    assert.ok(nodeIsInsideHorizontally, JSON.stringify(measured));
    const nodeIsBelowVisibleTop = measured.node.top >= measured.visible.top;
    const nodeIsAboveVisibleBottom = measured.node.bottom <= measured.visible.bottom;
    const nodeIsInsideVertically = nodeIsBelowVisibleTop && nodeIsAboveVisibleBottom;
    assert.ok(nodeIsInsideVertically, JSON.stringify(measured));
}

async function assertNewDocumentNodeIsDrawnAndNotClippedByAZeroSizeSvg() {
    await executeNewButtonClickAfterReset();
    // A click at the node center must hit the node, not the page behind it.
    const hitNodeId = await executeExpression(`(() => {
        const node = document.querySelector('#diagram g.node');
        const rect = node.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hitNode = hit && hit.closest('g.node');
        return hitNode ? hitNode.id : 'hit: ' + (hit ? hit.tagName + '#' + hit.id : 'nothing');
    })()`);
    const nodeId = await executeExpression("document.querySelector('#diagram g.node').id");
    assert.equal(hitNodeId, nodeId);
}

async function getHitNodeIdsAtEachNodeCenter(): Promise<string[]> {
    return JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#diagram g.node')].map((node) => {
        const rect = node.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const hitNode = hit && hit.closest('g.node');
        return hitNode ? hitNode.id : 'none';
    }))`));
}

async function assertADiagramWithTwoUnconnectedNodesDrawsBothNodes() {
    await resetEditorFixture();
    await executeExpression("codeBox.value = 'flowchart TD\\n  B_ONE[One]\\n  B_TWO[Two]'; codeBox.dispatchEvent(new Event('input')); render()");
    // await waitMilliseconds(1000);
    const hitNodeIds = await getHitNodeIdsAtEachNodeCenter();
    assert.equal(hitNodeIds.length, 2);
    for (const hitNodeId of hitNodeIds) {
        const startsWithDiagramPrefix = hitNodeId.startsWith("diagram-");
        const includesFlowchartPrefix = hitNodeId.includes("flowchart-B_");
        const isDrawnFlowchartNode = startsWithDiagramPrefix && includesFlowchartPrefix;
        assert.ok(isDrawnFlowchartNode, JSON.stringify(hitNodeIds));
    }
}

function registerNewDocumentShowsNodeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    afterEach(stopTypingBurst);
    test("test_new_document_renders_its_node_without_an_error", assertNewDocumentRendersItsNodeWithoutAnError);
    test("test_new_document_node_is_inside_the_visible_output_area", assertNewDocumentNodeIsInsideTheVisibleOutputArea);
    test("test_new_document_node_is_drawn_and_not_clipped_by_a_zero_size_svg", assertNewDocumentNodeIsDrawnAndNotClippedByAZeroSizeSvg);
    test("test_a_diagram_with_two_unconnected_nodes_draws_both_nodes", assertADiagramWithTwoUnconnectedNodesDrawsBothNodes);
}

describe("new document shows node", registerNewDocumentShowsNodeTests);
