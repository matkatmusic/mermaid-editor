import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { HoverFakes, createFakeActionMenuPicturesModule, createFakeChangedBlocksModule, createFakeDomModule, createFakeHoverEvent, createFakeMenuItemsModule, createFakeRenderHelpersModule, resetFakesAndLoadHover } from "./viewportMenuHoverFakes.ts";

async function resetFakesAndLoadHoverWithFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../model/changedBlocks.ts", createFakeChangedBlocksModule);
    mock.module("./actionMenuPictures.ts", createFakeActionMenuPicturesModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    mock.module("./viewportMenuItems.ts", createFakeMenuItemsModule);
    return resetFakesAndLoadHover();
}

function assertHoverEventWithActionHasAButtonWithThatAction(): void {
    // Scenario: a hover event over a button carries the action of the button.
    const hoverEvent = createFakeHoverEvent("someAction");
    // Step: the closest button has that action.
    const button = (hoverEvent.target as unknown as { closest: () => { dataset: { menuAction: string } } }).closest();
    assert.equal(button.dataset.menuAction, "someAction");
}

function assertHoverEventButtonReportsTheHolderButtonBox(): void {
    // Scenario: the hover event button reports the button box of the holder.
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
    await resetFakesAndLoadHoverWithFakeModules();
    // Step: the nodes are A, B, C and none has a class.
    const nodeIds: string[] = [];
    let anyNodeHasClass = false;
    for (const nodeEl of fakes.nodeElements) {
        nodeIds.push(nodeEl.id);
        if (nodeEl.classes.size > 0) {
            anyNodeHasClass = true;
        }
    }
    assert.deepEqual(nodeIds, ["A", "B", "C"]);
    assert.equal(anyNodeHasClass, false);
}

async function assertResetFakesClearsChangedBlockIds(): Promise<void> {
    // Scenario: a reset removes the changed block ids.  Step: set a changed id, then reset.
    const fakes = HoverFakes.getInstance();
    fakes.changedBlockIds = ["B"];
    await resetFakesAndLoadHoverWithFakeModules();
    // Step: the list is empty.
    assert.deepEqual(fakes.changedBlockIds, []);
}

async function assertResetFakesHidesAndEmptiesTheActionMenuPicture(): Promise<void> {
    // Scenario: a reset hides the picture and removes its content.  Step: show the picture with content, then reset.
    const fakes = HoverFakes.getInstance();
    fakes.actionMenuPicture.hidden = false;
    fakes.actionMenuPicture.innerHTML = "<svg></svg>";
    await resetFakesAndLoadHoverWithFakeModules();
    // Step: the picture is hidden and empty.
    assert.equal(fakes.actionMenuPicture.hidden, true);
    assert.equal(fakes.actionMenuPicture.innerHTML, "");
}

async function assertResetFakesReturnsTheSameHoverModuleEachTime(): Promise<void> {
    // Scenario: the hover module loads once.  Step: reset twice.
    const firstHover = await resetFakesAndLoadHoverWithFakeModules();
    const secondHover = await resetFakesAndLoadHoverWithFakeModules();
    // Step: both calls give the same module.
    assert.equal(firstHover, secondHover);
}

test("assertHoverEventWithActionHasAButtonWithThatAction", assertHoverEventWithActionHasAButtonWithThatAction);
test("assertHoverEventButtonReportsTheHolderButtonBox", assertHoverEventButtonReportsTheHolderButtonBox);
test("assertHoverEventWithoutActionHasNoButton", assertHoverEventWithoutActionHasNoButton);
test("assertResetFakesLeavesThreeNodeElementsWithoutClasses", assertResetFakesLeavesThreeNodeElementsWithoutClasses);
test("assertResetFakesClearsChangedBlockIds", assertResetFakesClearsChangedBlockIds);
test("assertResetFakesHidesAndEmptiesTheActionMenuPicture", assertResetFakesHidesAndEmptiesTheActionMenuPicture);
test("assertResetFakesReturnsTheSameHoverModuleEachTime", assertResetFakesReturnsTheSameHoverModuleEachTime);
