import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { HoverFakes, createFakeActionMenuPicturesModule, createFakeChangedBlocksModule, createFakeDomModule, createFakeHoverEvent, createFakeMenuItemsModule, createFakeRenderHelpersModule, resetFakesAndLoadHover } from "./viewportMenuHoverFakes.ts";

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../model/changedBlocks.ts", createFakeChangedBlocksModule);
    mock.module("./actionMenuPictures.ts", createFakeActionMenuPicturesModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    mock.module("./viewportMenuItems.ts", createFakeMenuItemsModule);
}

async function test_applyMenuHover_shows_the_item_picture_beside_the_menu() {
    // Scenario: hovering a menu button shows its action picture right of the menu when there is room.  Step: hover a button whose action has a picture.
    const hover = await resetFakesAndLoadHover();
    const fakes = HoverFakes.getInstance();
    hover.applyMenuHover(createFakeHoverEvent("fakeAction"));
    // Step: the picture is visible and holds the action picture.  Step: the picture sits 8 pixels right of the menu, at the height of the button.
    assert.equal(fakes.actionMenuPicture.hidden, false);
    assert.equal(fakes.actionMenuPicture.innerHTML, "<svg>fake</svg>");
    assert.equal(fakes.actionMenuPicture.style.left, "208px");
    assert.equal(fakes.actionMenuPicture.style.top, "50px");
}

async function test_applyMenuHover_dims_each_block_that_the_action_leaves_alone() {
    // Scenario: blocks that are neither selected nor changed by the action get the dimmed class.  Step: block A is selected, block B is changed by the action, block C is neither.
    const hover = await resetFakesAndLoadHover();
    const fakes = HoverFakes.getInstance();
    hover.setOpenMenuContext({ graph: {} as never, selectedIds: ["A"] });
    fakes.changedBlockIds = ["B"];
    // Step: hover the button.
    hover.applyMenuHover(createFakeHoverEvent("fakeAction"));
    // Step: only block C is dimmed.
    const dimmedIds: string[] = [];
    for (const nodeEl of fakes.nodeElements) {
        const isDimmed = nodeEl.classes.has("menu-dimmed");
        if (isDimmed) {
            dimmedIds.push(nodeEl.id);
        }
    }
    assert.deepEqual(dimmedIds, ["C"]);
}

async function test_applyMenuHover_clears_the_hover_when_the_pointer_is_not_on_a_menu_button() {
    // Scenario: moving the pointer off the buttons hides the picture and removes the dimming.  Step: dim block C first.
    const hover = await resetFakesAndLoadHover();
    const fakes = HoverFakes.getInstance();
    fakes.nodeElements[2]!.classes.add("menu-dimmed");
    fakes.actionMenuPicture.hidden = false;
    // Step: hover something that is not a menu button.
    hover.applyMenuHover(createFakeHoverEvent(null));
    // Step: the picture is hidden and no block is dimmed.
    assert.equal(fakes.actionMenuPicture.hidden, true);
    assert.equal(fakes.nodeElements[2]!.classes.has("menu-dimmed"), false);
}

async function test_applyMenuHover_throws_when_no_menu_item_has_the_hovered_action() {
    // Scenario: a button with an unknown action is a bug, so the hover throws.  Step: hover a button with an action that no menu item has.
    const hover = await resetFakesAndLoadHover();
    function applyUnknownActionHover() {
        hover.applyMenuHover(createFakeHoverEvent("unknownAction"));
    }
    // Step: the call throws.
    assert.throws(applyUnknownActionHover, /unknownAction/);
}

test("test_applyMenuHover_shows_the_item_picture_beside_the_menu", test_applyMenuHover_shows_the_item_picture_beside_the_menu);
test("test_applyMenuHover_dims_each_block_that_the_action_leaves_alone", test_applyMenuHover_dims_each_block_that_the_action_leaves_alone);
test("test_applyMenuHover_clears_the_hover_when_the_pointer_is_not_on_a_menu_button", test_applyMenuHover_clears_the_hover_when_the_pointer_is_not_on_a_menu_button);
test("test_applyMenuHover_throws_when_no_menu_item_has_the_hovered_action", test_applyMenuHover_throws_when_no_menu_item_has_the_hovered_action);

if (import.meta.main) {
    main();
}
