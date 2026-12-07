import { executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

export function getSourceText(): string {
    return [
        "flowchart TD",
        '  B_ONE["Short"]',
        '  Q_ONE{{"Does it work?"}}',
        '  Q_CHOICE_ONE_Y["Yes"]',
        '  Q_CHOICE_ONE_N["No"]',
        "  B_ONE --> Q_ONE",
        "  Q_ONE --> Q_CHOICE_ONE_Y",
        "  Q_ONE --> Q_CHOICE_ONE_N",
    ].join("\n");
}
export async function loadSource(extraLines: string[]) {
    await resetEditorFixture();
    await setEditorSource([getSourceText(), ...extraLines].join("\n"));
    // await waitMilliseconds(700);
}
export function containsLineIncluding(lines: string[], text: string): boolean {
    for (const line of lines) {
        const lineIncludesText = line.includes(text);
        if (lineIncludesText)
            return true;
    }
    return false;
}
interface Point { x: number; y: number }
// Points to double click: inside the shape edge, at the text middle, or in the padding.
export async function findClickPoint(id: string, place: "empty" | "text" | "padding"): Promise<Point> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const shapeBox = node.querySelector('rect, polygon').getBoundingClientRect();
        const textBox = node.querySelector('.nodeLabel').getBoundingClientRect();
        if ('${place}' === 'empty')
            return { x: shapeBox.left + 12, y: (shapeBox.top + shapeBox.bottom) / 2 };
        if ('${place}' === 'padding')
            return { x: shapeBox.left + 2, y: (shapeBox.top + shapeBox.bottom) / 2 };
        return { x: (textBox.left + textBox.right) / 2, y: (textBox.top + textBox.bottom) / 2 };
    })())`));
}
export async function dispatchDoubleClickWithMouse(point: Point) {
    for (const clickCount of [1, 2]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount });
        await waitMilliseconds(40);
    }
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(700);
}
export async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}
