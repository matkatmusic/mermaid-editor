import { mock, test } from "bun:test";
import assert from "node:assert/strict";

import { createBlockNode } from "./nodeResizeGrabTestFakes.ts";
import { FakeDomPoint } from "./nodeResizeGrabTestFakes.ts";
import { createFakeDomModule, createFakeRenderHelpersModule, findGrabOnOneNode, loadNodeResizeGrabWithNodes } from "./nodeResizeGrabLoader.ts";

function installFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
}

async function assertFakeDomModuleListsTheLoadedNodes() {
    // Scenario: the fake dom module lists the nodes that the loader stored.  Step: load the module with one node.
    installFakeModules();
    const node = createBlockNode();
    await loadNodeResizeGrabWithNodes([node]);
    // Step: ask the fake diagram box for nodes.
    const listedNodes = createFakeDomModule().diagramBox.querySelectorAll();
    // Step: the list holds the one node.
    assert.deepEqual(listedNodes, [node]);
}

async function assertFakeDomModuleListsNoNodesForEmptyList() {
    // Scenario: the loader stored an empty list, so the diagram box lists nothing.  Step: load the module with no nodes.
    installFakeModules();
    await loadNodeResizeGrabWithNodes([]);
    // Step: ask the fake diagram box for nodes.
    const listedNodes = createFakeDomModule().diagramBox.querySelectorAll();
    // Step: the list is empty.
    assert.deepEqual(listedNodes, []);
}

function assertFakeRenderHelpersModuleGivesTheNodeId() {
    // Scenario: the fake node id reader returns the id of the node.  Step: make the fake module.
    const fakeModule = createFakeRenderHelpersModule();
    // Step: read the id of a node.
    const nodeId = fakeModule.getNodeId({ id: "B_ONE" });
    // Step: the id is the id of the node.
    assert.equal(nodeId, "B_ONE");
}

function assertFakeRenderHelpersModuleGivesEmptyNodeIdUnchanged() {
    // Scenario: an empty id is not changed.  Step: make the fake module.
    const fakeModule = createFakeRenderHelpersModule();
    // Step: read an empty id.
    const nodeId = fakeModule.getNodeId({ id: "" });
    // Step: the id is still empty.
    assert.equal(nodeId, "");
}

async function assertLoaderSetsTheFakeDomPoint() {
    // Scenario: the loader puts the fake point class in the global scope.  Step: load the module with no nodes.
    installFakeModules();
    await loadNodeResizeGrabWithNodes([]);
    // Step: the global point class is the fake point class.
    assert.equal((globalThis as unknown as { DOMPoint: unknown }).DOMPoint, FakeDomPoint);
}

async function assertLoaderReturnsTheModuleWithFindGrabAt() {
    // Scenario: the loader returns the real module under test.  Step: load the module with no nodes.
    installFakeModules();
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([]);
    // Step: the module has the function that finds a grab.
    assert.equal(typeof nodeResizeGrab.findGrabAt, "function");
}

async function assertFindGrabOnOneNodeGivesLeftGrabOnLeftOutline() {
    // Scenario: the mouse is on the left outline of the one node.  Step: find the grab on a block node.
    installFakeModules();
    const grab = await findGrabOnOneNode(createBlockNode(), 101, 125);
    // Step: the grab is a left grab.
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.right, false);
}

async function assertFindGrabOnOneNodeGivesNoGrabInMiddle() {
    // Scenario: the mouse is in the middle of the one node.  Step: find the grab on a block node.
    installFakeModules();
    const grab = await findGrabOnOneNode(createBlockNode(), 150, 125);
    // Step: there is no grab.
    assert.equal(grab, null);
}

async function assertFindGrabOnOneNodeGivesNoGrabFarOutside() {
    // Scenario: the mouse is far outside the one node.  Step: find the grab on a block node.
    installFakeModules();
    const grab = await findGrabOnOneNode(createBlockNode(), 0, 0);
    // Step: there is no grab.
    assert.equal(grab, null);
}

test("createFakeDomModule: the diagram box lists the loaded nodes", assertFakeDomModuleListsTheLoadedNodes);
test("createFakeDomModule: the diagram box lists nothing for an empty list", assertFakeDomModuleListsNoNodesForEmptyList);
test("createFakeRenderHelpersModule: the node id is the id of the node", assertFakeRenderHelpersModuleGivesTheNodeId);
test("createFakeRenderHelpersModule: an empty id stays empty", assertFakeRenderHelpersModuleGivesEmptyNodeIdUnchanged);
test("loadNodeResizeGrabWithNodes: sets the fake point class", assertLoaderSetsTheFakeDomPoint);
test("loadNodeResizeGrabWithNodes: returns the module with findGrabAt", assertLoaderReturnsTheModuleWithFindGrabAt);
test("findGrabOnOneNode: the left outline gives a left grab", assertFindGrabOnOneNodeGivesLeftGrabOnLeftOutline);
test("findGrabOnOneNode: the middle gives no grab", assertFindGrabOnOneNodeGivesNoGrabInMiddle);
test("findGrabOnOneNode: far outside gives no grab", assertFindGrabOnOneNodeGivesNoGrabFarOutside);
