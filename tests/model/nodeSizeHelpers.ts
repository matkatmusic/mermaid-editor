import { executeExpression } from "../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../editor-helpers.ts";

export function getBody(): string {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_A{{"Does it work?"}}',
        '  Q_CHOICE_A_Y["Yes"]',
        '  Q_CHOICE_A_N["No"]',
        '  B_END["End"]',
        "  B_START --> Q_A",
        "  Q_A --> Q_CHOICE_A_Y --> B_END",
        "  Q_A --> Q_CHOICE_A_N --> B_END",
    ].join("\n");
}

// 25 zeros in the page font measure 209.77 px; the node box adds 8 px of padding.
export function getMinimumNodeWidth(): number {
    return 209.77 + 8;
}

// 2 text rows of 24 px each, plus 8 px of padding.
export function getMinimumNodeHeight(): number {
    return 48 + 8;
}

export async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(600);
}

export async function readNodeBox(id: string): Promise<{ width: number; height: number }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const box = document.querySelector('#diagram g.node[id*="flowchart-${id}-"] rect').getBBox();
        return { width: box.width, height: box.height };
    })())`));
}

export async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}
