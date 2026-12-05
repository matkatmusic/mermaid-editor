import { test, mock, beforeEach } from "bun:test";
import assert from "node:assert/strict";

interface FakeNodeElement { id: string; classes: Set<string>; classList: { add: (name: string) => void; remove: (name: string) => void } }

const fakeNodeElements: FakeNodeElement[] = [];
const fakeActionMenuPicture = { hidden: false, innerHTML: "", style: { left: "", top: "" } };
const fakeMenuBox = { left: 100, right: 200 };
const fakeButtonBox = { top: 50 };
let fakeChangedBlockIds: string[] = [];

mock.module("../../app/dom.ts", () => ({
    actionMenuPicture: fakeActionMenuPicture,
    viewportMenu: { getBoundingClientRect: () => fakeMenuBox },
    diagramBox: { querySelectorAll: (selector: string) => selector === "g.node" ? fakeNodeElements : fakeNodeElements.filter((nodeEl) => nodeEl.classes.has("menu-dimmed")) },
}));
mock.module("../../model/changed-blocks.ts", () => ({ findChangedBlockIds: () => fakeChangedBlockIds }));
mock.module("./action-menu-pictures.ts", () => ({ getActionMenuPictures: () => ({ fakeAction: "<svg>fake</svg>" }) }));
mock.module("./render-helpers.ts", () => ({ getNodeId: (nodeEl: { id: string }) => nodeEl.id }));
mock.module("./viewport-menu-items.ts", () => ({ getMenuItems: () => [{ action: "fakeAction", buildSourceAfter: () => "fake source" }] }));

const globalScope = globalThis as unknown as Record<string, unknown>;
globalScope.window = { innerWidth: 1000, innerHeight: 800 };

const hover = await import("./viewport-menu-hover.ts");

function makeFakeNodeElement(id: string): FakeNodeElement {
    const classes = new Set<string>();
    return { id, classes, classList: { add: (name) => {
        classes.add(name);
    }, remove: (name) => {
        classes.delete(name);
    } } };
}

function makeFakeHoverEvent(menuAction: string | null): MouseEvent {
    const button = menuAction === null ? null : { dataset: { menuAction }, getBoundingClientRect: () => fakeButtonBox };
    return { target: { closest: () => button } } as unknown as MouseEvent;
}

beforeEach(() => {
    fakeNodeElements.length = 0;
    fakeNodeElements.push(makeFakeNodeElement("A"), makeFakeNodeElement("B"), makeFakeNodeElement("C"));
    fakeChangedBlockIds = [];
    fakeActionMenuPicture.hidden = true;
    fakeActionMenuPicture.innerHTML = "";
    hover.setOpenMenuContext({ graph: {} as never, selectedIds: [] });
});

test("test_applyMenuHover_shows_the_item_picture_beside_the_menu", () => {
    // Scenario: hovering a menu button shows the picture of its action to the right of the menu when there is room.  Step: hover a button whose action has a picture.
    hover.applyMenuHover(makeFakeHoverEvent("fakeAction"));
    // Step: the picture is visible, holds the action picture, and sits 8 pixels right of the menu at the height of the button.
    assert.equal(fakeActionMenuPicture.hidden, false);
    assert.equal(fakeActionMenuPicture.innerHTML, "<svg>fake</svg>");
    assert.equal(fakeActionMenuPicture.style.left, "208px");
    assert.equal(fakeActionMenuPicture.style.top, "50px");
});

test("test_applyMenuHover_dims_each_block_that_the_action_leaves_alone", () => {
    // Scenario: blocks that are neither selected nor changed by the action get the dimmed class.  Step: block A is selected, block B is changed by the action, block C is neither.
    hover.setOpenMenuContext({ graph: {} as never, selectedIds: ["A"] });
    fakeChangedBlockIds = ["B"];
    // Step: hover the button.
    hover.applyMenuHover(makeFakeHoverEvent("fakeAction"));
    // Step: only block C is dimmed.
    const dimmedIds = fakeNodeElements.filter((nodeEl) => nodeEl.classes.has("menu-dimmed")).map((nodeEl) => nodeEl.id);
    assert.deepEqual(dimmedIds, ["C"]);
});

test("test_applyMenuHover_clears_the_hover_when_the_pointer_is_not_on_a_menu_button", () => {
    // Scenario: moving the pointer off the buttons hides the picture and removes the dimming.  Step: dim block C first.
    fakeNodeElements[2]!.classes.add("menu-dimmed");
    fakeActionMenuPicture.hidden = false;
    // Step: hover something that is not a menu button.
    hover.applyMenuHover(makeFakeHoverEvent(null));
    // Step: the picture is hidden and no block is dimmed.
    assert.equal(fakeActionMenuPicture.hidden, true);
    assert.equal(fakeNodeElements[2]!.classes.has("menu-dimmed"), false);
});

test("test_applyMenuHover_throws_when_no_menu_item_has_the_hovered_action", () => {
    // Scenario: a button with an unknown action is a bug, so the hover throws.  Step: hover a button with an action that no menu item has.  Step: the call throws.
    assert.throws(() => hover.applyMenuHover(makeFakeHoverEvent("unknownAction")), /unknownAction/);
});
