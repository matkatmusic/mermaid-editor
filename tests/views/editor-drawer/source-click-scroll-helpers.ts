import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView } from "../../filtered-route-view-helpers.ts";

// A chain of 30 blocks is taller than the diagram area. Line 2 names only the last block.
function buildChainSource(): string {
    const chainEdges: string[] = [];
    const chainBlocks: string[] = [];
    for (let index = 0; index < 29; index++) {
        chainEdges.push(`  B_${index + 1} --> B_${index + 2}`);
        chainBlocks.push(`  B_${index + 1}["Step ${index + 1}"]`);
    }
    return ["flowchart TD", '  B_30["Last"]', ...chainEdges, ...chainBlocks].join("\n");
}

export interface Point {
    x: number;
    y: number;
}

export async function loadChainScrolledToTop() {
    await resetEditorFixture();
    await setEditorSource(buildChainSource());
    await executeExpression("document.getElementById('output').scrollTop = 0");
    await waitForTwoFrames();
}

// The middle of the first place where the text shows in the editor line.
export async function findTextPoint(lineNumber: number, text: string): Promise<Point> {
    return JSON.parse(await executeExpression<string>(buildTextPointExpression(lineNumber, text))) as Point;
}

function buildTextPointExpression(lineNumber: number, text: string): string {
    return `JSON.stringify((() => {
        const line = document.querySelectorAll('#code .cm-line')[${lineNumber - 1}];
        const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            const start = current.data.indexOf(${JSON.stringify(text)});
            if (start === -1) continue;
            const range = document.createRange();
            range.setStart(current, start);
            range.setEnd(current, start + ${text.length});
            const rect = range.getBoundingClientRect();
            return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
    })())`;
}

export async function findLineNumberPoint(lineNumber: number): Promise<Point> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const number = [...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].find((element) => element.style.visibility !== 'hidden' && element.textContent === '${lineNumber}');
        const rect = number.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`)) as Point;
}

export async function dispatchMouseClickAtPoint(point: Point) {
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
    await waitForTwoFrames();
}

export async function isBlockInDiagramView(id: string): Promise<boolean> {
    return executeExpression<boolean>(`(() => {
        const view = document.getElementById('output').getBoundingClientRect();
        const block = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
        return block.top >= view.top && block.bottom <= view.bottom;
    })()`);
}

// The mouse starts away from the line numbers, because it keeps its place between tests.
export async function readLineNumberLookAfterHover(lineNumber: number) {
    const point = await findLineNumberPoint(lineNumber);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 0, y: 0 });
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
    await waitForTwoFrames();
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const number = document.elementFromPoint(${point.x}, ${point.y}).closest('.cm-gutterElement');
        const style = getComputedStyle(number);
        return { underline: style.textDecorationLine, cursor: style.cursor, tooltip: number.title };
    })())`)) as { underline: string; cursor: string; tooltip: string };
}

// The one path view of this source takes the Yes choice, so it hides B_NO. Line 7 declares B_NO.
export async function loadOnePathView() {
    await resetEditorFixture();
    await setEditorSource(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
}

export async function readShownPopupText(): Promise<string> {
    return executeExpression<string>("(() => { const popup = document.getElementById('notInDiagramPopup'); return popup.checkVisibility() ? popup.textContent : ''; })()");
}
