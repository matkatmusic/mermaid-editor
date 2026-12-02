import { executeExpression, send, waitForExpression } from "./cdp.ts";

async function rightClickAt(x: number, y: number) {
    await executeExpression("document.getElementById('viewportMenu').hidden = true");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", clickCount: 1 });
}

// Presses and releases the right mouse button at the center of the block; the menu opens.
export async function rightClickNodeWithMouse(id: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = node.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await rightClickAt(center.x, center.y);
    await waitForExpression("!document.getElementById('viewportMenu').hidden");
}

// Presses and releases the right mouse button near the top left corner of the diagram viewport.
export async function rightClickEmptySpaceWithMouse() {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.getElementById('output').getBoundingClientRect();
        return { x: rect.left + 30, y: rect.top + 30 };
    })())`));
    await rightClickAt(point.x, point.y);
    await waitForExpression("!document.getElementById('viewportMenu').hidden");
}

export function readActionMenuTexts() {
    return executeExpression<string[]>("[...document.querySelectorAll('#viewportMenu button')].filter((button) => !button.hidden).map((button) => button.textContent)");
}

// Presses and releases the left mouse button at the center of the menu item, then waits for the edit.
export async function clickActionMenuItem(text: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const button = [...document.querySelectorAll('#viewportMenu button')].find((candidate) => candidate.textContent === ${JSON.stringify(text)});
        const rect = button.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await executeExpression("window.editorActionPromise");
}
