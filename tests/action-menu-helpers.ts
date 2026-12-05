import { executeExpression, send, waitForExpression } from "./cdp.ts";

async function dispatchRightClickAt(x: number, y: number) {
    await executeExpression("document.getElementById('viewportMenu').hidden = true");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", clickCount: 1 });
}

// Presses and releases the right mouse button at the center of the block; the menu opens.
export async function triggerRightClickOnNodeWithMouse(id: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const rect = node.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await dispatchRightClickAt(center.x, center.y);
    await waitForExpression("!document.getElementById('viewportMenu').hidden");
}

// Presses and releases the right mouse button near the top left corner of the diagram viewport.
export async function triggerRightClickOnEmptySpaceWithMouse() {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.getElementById('output').getBoundingClientRect();
        return { x: rect.left + 30, y: rect.top + 30 };
    })())`));
    await dispatchRightClickAt(point.x, point.y);
    await waitForExpression("!document.getElementById('viewportMenu').hidden");
}

export function readActionMenuTexts() {
    return executeExpression<string[]>("[...document.querySelectorAll('#viewportMenu button')].filter((button) => !button.hidden).map((button) => button.textContent)");
}

// The block that the menu actions work on: the first selected block.
export function readFirstSelectedNodeId() {
    return executeExpression<string>("(state.multiSelectedNodeIds.length ? state.multiSelectedNodeIds : [state.selectedEditorNodeId])[0]");
}

async function dispatchMenuButtonClick(findButtonExpression: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const button = ${findButtonExpression};
        const rect = button.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await executeExpression("window.editorActionPromise");
}

// Presses and releases the left mouse button at the center of the menu item, then waits for the edit.
export async function dispatchClickOnActionMenuItemByText(text: string) {
    await dispatchMenuButtonClick(`[...document.querySelectorAll('#viewportMenu button')].find((candidate) => candidate.textContent === ${JSON.stringify(text)})`);
}

// The same click, for an item that has the action key of the table in viewport-menu.ts.
export async function dispatchClickOnActionMenuItemByAction(action: string) {
    await dispatchMenuButtonClick(`document.querySelector('#viewportMenu button[data-menu-action="${action}"]')`);
}

// Opens the menu with a right-click on the selected block, so the selection stays.
export async function openActionMenuOnSelection() {
    // A click in the downstream view selects the block again after its render.
    await waitForExpression("state.selectedEditorNodeId || state.multiSelectedNodeIds.length");
    await triggerRightClickOnNodeWithMouse(await readFirstSelectedNodeId());
}

// An open menu covers the blocks under it, so a test that only reads the menu closes it.
export async function closeActionMenu() {
    await executeExpression("document.getElementById('viewportMenu').hidden = true");
}

// Moves the real mouse onto the center of the menu item with the action key.
export async function moveMouseOntoActionMenuItem(action: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.querySelector('#viewportMenu button[data-menu-action="${action}"]').getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: center.x, y: center.y });
}

// Moves the real mouse to the top left corner of the page, away from the menu.
export async function moveMouseAwayFromActionMenu() {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
}

// Opens the menu on the selection and tells whether the item with the action key is in it.
export async function isActionMenuItemShown(action: string) {
    await openActionMenuOnSelection();
    const isShown = (await readActionMenuItemState(action)) !== null;
    await closeActionMenu();
    return isShown;
}

// Opens the menu on the selection and tells whether the item is grey, as a filtered route view refuses it.
export async function isActionMenuItemDisabled(action: string) {
    await openActionMenuOnSelection();
    const isDisabled = (await readActionMenuItemState(action))!.isDisabled;
    await closeActionMenu();
    return isDisabled;
}

export function readActionMenuItemState(action: string) {
    return executeExpression<{ isDisabled: boolean; title: string } | null>(`(() => {
        const button = document.querySelector('#viewportMenu button[data-menu-action="${action}"]');
        return button ? { isDisabled: button.disabled, title: button.title } : null;
    })()`);
}
