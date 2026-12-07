import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { HoverFakes, createFakeActionMenuPicturesModule, createFakeChangedBlocksModule, createFakeDomModule, createFakeMenuItemsModule, createFakeRenderHelpersModule } from "./viewportMenuHoverFakes.ts";

function installFakeModules(): void {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../model/changedBlocks.ts", createFakeChangedBlocksModule);
    mock.module("./actionMenuPictures.ts", createFakeActionMenuPicturesModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    mock.module("./viewportMenuItems.ts", createFakeMenuItemsModule);
}

function main(): void {
    installFakeModules();
}

function assertGetInstanceReturnsTheSameObjectEachTime(): void {
    // Scenario: the fakes holder is a single shared object.  Step: ask for the holder twice.
    const firstInstance = HoverFakes.getInstance();
    const secondInstance = HoverFakes.getInstance();
    // Step: both calls give the same object.
    assert.equal(firstInstance, secondInstance);
}

function assertDomModuleSharesTheHolderActionMenuPicture(): void {
    // Scenario: the fake dom module exposes the picture box of the holder.  Step: build the fake dom module.
    const domModule = createFakeDomModule();
    // Step: the picture box is the same object as the one in the holder.
    assert.equal(domModule.actionMenuPicture, HoverFakes.getInstance().actionMenuPicture);
}

function assertDomModuleMenuBoxMatchesTheHolderMenuBox(): void {
    // Scenario: the fake menu reports the menu box of the holder.
    const domModule = createFakeDomModule();
    HoverFakes.getInstance().menuBox = { left: 11, right: 22 };
    // Step: the fake menu returns the new box.
    assert.deepEqual(domModule.viewportMenu.getBoundingClientRect(), { left: 11, right: 22 });
}

function assertDomModuleReturnsAllNodeElementsForNodeSelector(): void {
    // Scenario: the selector "g.node" returns every node element.  Step: the holder has no node elements.
    const fakes = HoverFakes.getInstance();
    fakes.nodeElements = [];
    // Step: ask the fake diagram box for "g.node".
    const foundElements = createFakeDomModule().diagramBox.querySelectorAll("g.node");
    // Step: the answer is the holder list.
    assert.equal(foundElements, fakes.nodeElements);
}

function assertDomModuleReturnsOnlyDimmedNodeElementsForOtherSelectors(): void {
    // Scenario: any other selector returns only the dimmed node elements.
    const fakes = HoverFakes.getInstance();
    const plainNode = { id: "plain", classes: new Set<string>(), classList: { add: () => {}, remove: () => {} } };
    const dimmedNode = { id: "dimmed", classes: new Set<string>(["menu-dimmed"]), classList: { add: () => {}, remove: () => {} } };
    fakes.nodeElements = [plainNode, dimmedNode];
    // Step: ask for the dimmed selector.
    const foundElements = createFakeDomModule().diagramBox.querySelectorAll(".menu-dimmed");
    // Step: only the dimmed node comes back.
    const foundIds: string[] = [];
    for (const foundElement of foundElements)
        foundIds.push(foundElement.id);
    assert.deepEqual(foundIds, ["dimmed"]);
}

function assertDomModuleReturnsNothingWhenNoNodeIsDimmed(): void {
    // Scenario: the holder has no dimmed node.  Step: the holder has one plain node.
    const fakes = HoverFakes.getInstance();
    fakes.nodeElements = [{ id: "plain", classes: new Set<string>(), classList: { add: () => {}, remove: () => {} } }];
    // Step: ask for the dimmed selector.
    const foundElements = createFakeDomModule().diagramBox.querySelectorAll(".menu-dimmed");
    // Step: the list is empty.
    assert.deepEqual(foundElements, []);
}

function assertChangedBlocksModuleReturnsTheHolderChangedBlockIds(): void {
    // Scenario: the fake changed blocks module reads the ids of the holder.
    HoverFakes.getInstance().changedBlockIds = ["X", "Y"];
    // Step: call the fake finder.
    const changedBlockIds = createFakeChangedBlocksModule().findChangedBlockIds();
    // Step: the ids are the ones that were set.
    assert.deepEqual(changedBlockIds, ["X", "Y"]);
}

function assertActionMenuPicturesModuleReturnsTheFakeActionPicture(): void {
    // Scenario: the fake picture module knows one action.  Step: call the fake getter.
    const actionPictures = createFakeActionMenuPicturesModule().getActionMenuPictures();
    // Step: the answer holds the picture of the fake action.
    assert.deepEqual(actionPictures, { fakeAction: "<svg>fake</svg>" });
}

function assertRenderHelpersModuleReturnsTheNodeId(): void {
    // Scenario: the fake render helper returns the id of a node element.
    const nodeId = createFakeRenderHelpersModule().getNodeId({ id: "node7" });
    // Step: the answer is the id.
    assert.equal(nodeId, "node7");
}

function assertMenuItemsModuleHasOneItemWithTheFakeAction(): void {
    // Scenario: the fake menu items module has one item.  Step: call the fake getter.
    const menuItems = createFakeMenuItemsModule().getMenuItems();
    // Step: there is one item and its action is the fake action.
    assert.equal(menuItems.length, 1);
    assert.equal(menuItems[0].action, "fakeAction");
    // Step: the item builds the fake source.
    assert.equal(menuItems[0].buildSourceAfter(), "fake source");
}

test("assertGetInstanceReturnsTheSameObjectEachTime", assertGetInstanceReturnsTheSameObjectEachTime);
test("assertDomModuleSharesTheHolderActionMenuPicture", assertDomModuleSharesTheHolderActionMenuPicture);
test("assertDomModuleMenuBoxMatchesTheHolderMenuBox", assertDomModuleMenuBoxMatchesTheHolderMenuBox);
test("assertDomModuleReturnsAllNodeElementsForNodeSelector", assertDomModuleReturnsAllNodeElementsForNodeSelector);
test("assertDomModuleReturnsOnlyDimmedNodeElementsForOtherSelectors", assertDomModuleReturnsOnlyDimmedNodeElementsForOtherSelectors);
test("assertDomModuleReturnsNothingWhenNoNodeIsDimmed", assertDomModuleReturnsNothingWhenNoNodeIsDimmed);
test("assertChangedBlocksModuleReturnsTheHolderChangedBlockIds", assertChangedBlocksModuleReturnsTheHolderChangedBlockIds);
test("assertActionMenuPicturesModuleReturnsTheFakeActionPicture", assertActionMenuPicturesModuleReturnsTheFakeActionPicture);
test("assertRenderHelpersModuleReturnsTheNodeId", assertRenderHelpersModuleReturnsTheNodeId);
test("assertMenuItemsModuleHasOneItemWithTheFakeAction", assertMenuItemsModuleHasOneItemWithTheFakeAction);

if (import.meta.main) {
    main();
}
