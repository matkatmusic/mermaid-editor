import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { HoverFakes, createFakeActionMenuPicturesModule, createFakeChangedBlocksModule, createFakeDomModule, createFakeHoverEvent, createFakeMenuItemsModule, createFakeRenderHelpersModule, resetFakesAndLoadHover } from "./viewportMenuHoverFakes.ts";

mock.module("../../app/dom.ts", createFakeDomModule);
mock.module("../../model/changedBlocks.ts", createFakeChangedBlocksModule);
mock.module("./actionMenuPictures.ts", createFakeActionMenuPicturesModule);
mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
mock.module("./viewportMenuItems.ts", createFakeMenuItemsModule);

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
    // Scenario: the fake menu reports the menu box of the holder.  Step: build the fake dom module and set the holder menu box.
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
    // Scenario: any other selector returns only the dimmed node elements.  Step: the holder has one plain node and one dimmed node.
    const fakes = HoverFakes.getInstance();
    const plainNode = { id: "plain", classes: new Set<string>(), classList: { add: () => {}, remove: () => {} } };
    const dimmedNode = { id: "dimmed", classes: new Set<string>(["menu-dimmed"]), classList: { add: () => {}, remove: () => {} } };
    fakes.nodeElements = [plainNode, dimmedNode];
    // Step: ask for the dimmed selector.
    const foundElements = createFakeDomModule().diagramBox.querySelectorAll(".menu-dimmed");
    // Step: only the dimmed node comes back.
    assert.deepEqual(foundElements.map((nodeEl) => nodeEl.id), ["dimmed"]);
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
    // Scenario: the fake changed blocks module reads the ids of the holder.  Step: set the changed ids in the holder.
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
    // Scenario: the fake render helper returns the id of a node element.  Step: call the fake helper with an element that has an id.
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

function assertHoverEventWithActionHasAButtonWithThatAction(): void {
    // Scenario: a hover event over a button carries the action of the button.  Step: build the event with an action.
    const hoverEvent = createFakeHoverEvent("someAction");
    // Step: the closest button has that action.
    const button = (hoverEvent.target as unknown as { closest: () => { dataset: { menuAction: string } } }).closest();
    assert.equal(button.dataset.menuAction, "someAction");
}

function assertHoverEventButtonReportsTheHolderButtonBox(): void {
    // Scenario: the button of the hover event reports the button box of the holder.  Step: set the button box in the holder.
    HoverFakes.getInstance().buttonBox = { top: 77 };
    // Step: build the event and read the button box.
    const hoverEvent = createFakeHoverEvent("someAction");
    const button = (hoverEvent.target as unknown as { closest: () => { getBoundingClientRect: () => { top: number } } }).closest();
    // Step: the box is the one that was set.
    assert.deepEqual(button.getBoundingClientRect(), { top: 77 });
}

function assertHoverEventWithoutActionHasNoButton(): void {
    // Scenario: a hover event over empty space has no button.  Step: build the event with a null action.
    const hoverEvent = createFakeHoverEvent(null);
    // Step: the closest button is null.
    const button = (hoverEvent.target as unknown as { closest: () => unknown }).closest();
    assert.equal(button, null);
}

async function assertResetFakesLeavesThreeNodeElementsWithoutClasses(): Promise<void> {
    // Scenario: a reset leaves nodes A, B, and C with no classes.  Step: dirty the holder, then reset.
    const fakes = HoverFakes.getInstance();
    fakes.nodeElements = [];
    await resetFakesAndLoadHover();
    // Step: the nodes are A, B, C and none has a class.
    assert.deepEqual(fakes.nodeElements.map((nodeEl) => nodeEl.id), ["A", "B", "C"]);
    assert.equal(fakes.nodeElements.some((nodeEl) => nodeEl.classes.size > 0), false);
}

async function assertResetFakesClearsChangedBlockIds(): Promise<void> {
    // Scenario: a reset removes the changed block ids.  Step: set a changed id, then reset.
    const fakes = HoverFakes.getInstance();
    fakes.changedBlockIds = ["B"];
    await resetFakesAndLoadHover();
    // Step: the list is empty.
    assert.deepEqual(fakes.changedBlockIds, []);
}

async function assertResetFakesHidesAndEmptiesTheActionMenuPicture(): Promise<void> {
    // Scenario: a reset hides the picture and removes its content.  Step: show the picture with content, then reset.
    const fakes = HoverFakes.getInstance();
    fakes.actionMenuPicture.hidden = false;
    fakes.actionMenuPicture.innerHTML = "<svg></svg>";
    await resetFakesAndLoadHover();
    // Step: the picture is hidden and empty.
    assert.equal(fakes.actionMenuPicture.hidden, true);
    assert.equal(fakes.actionMenuPicture.innerHTML, "");
}

async function assertResetFakesReturnsTheSameHoverModuleEachTime(): Promise<void> {
    // Scenario: the hover module loads once.  Step: reset twice.
    const firstHover = await resetFakesAndLoadHover();
    const secondHover = await resetFakesAndLoadHover();
    // Step: both calls give the same module.
    assert.equal(firstHover, secondHover);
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
test("assertHoverEventWithActionHasAButtonWithThatAction", assertHoverEventWithActionHasAButtonWithThatAction);
test("assertHoverEventButtonReportsTheHolderButtonBox", assertHoverEventButtonReportsTheHolderButtonBox);
test("assertHoverEventWithoutActionHasNoButton", assertHoverEventWithoutActionHasNoButton);
test("assertResetFakesLeavesThreeNodeElementsWithoutClasses", assertResetFakesLeavesThreeNodeElementsWithoutClasses);
test("assertResetFakesClearsChangedBlockIds", assertResetFakesClearsChangedBlockIds);
test("assertResetFakesHidesAndEmptiesTheActionMenuPicture", assertResetFakesHidesAndEmptiesTheActionMenuPicture);
test("assertResetFakesReturnsTheSameHoverModuleEachTime", assertResetFakesReturnsTheSameHoverModuleEachTime);
