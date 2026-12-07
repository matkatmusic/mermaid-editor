import { executeExpression, send, waitForExpression, waitForRender } from "../../cdp.ts";
import { resetEditorFixture } from "../../editorHelpers.ts";

export function getLongName() {
    return "B_WRITE_STORED_STATE_TO_DOCKER_FOR_PRUNE_AND_THEN_FOR_EVERY_OTHER_VOLUME_OF_THE_HOST";
}

function getDiagramStyleLines(): string[] {
    return [
        "flowchart TD",
        "  classDef white fill:#ffffff,stroke:#000000",
        "  classDef magenta fill:#e632f8,stroke:#000000",
        "  classDef yellow fill:#ffffb2,stroke:#888888",
    ];
}

// B_SIDE is a second parent of the long block, so the phone shows a "(1)" badge button for it.
function getDiagramNodeLines(): string[] {
    return [
        '  B_A["A"]',
        `  ${getLongName()}["B"]`,
        '  Q_ASK{"Ask?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_END["End"]',
        '  B_SIDE["Side"]',
    ];
}

function getDiagramClassLines(): string[] {
    return [
        "  class B_A white",
        `  class ${getLongName()} magenta`,
        "  class Q_ASK yellow",
    ];
}

function getDiagramEdgeLines(): string[] {
    return [
        `  B_A --> ${getLongName()} --> Q_ASK`,
        `  B_SIDE --> ${getLongName()}`,
        "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
        "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    ];
}

function getDiagramForNodeNames(): string {
    const styleLines = getDiagramStyleLines();
    const nodeLines = getDiagramNodeLines();
    const classLines = getDiagramClassLines();
    const edgeLines = getDiagramEdgeLines();
    return [...styleLines, ...nodeLines, ...classLines, ...edgeLines, ""].join("\n");
}

export async function openNodeNamesDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-node-name.mmd', ${JSON.stringify(getDiagramForNodeNames())})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

// The lowest contrast that is easy to read, for normal text.
export function getReadableContrast() {
    return 4.5;
}

export function getShownBlocksSelector() {
    return "#phoneDiagram .phone-block, #phoneDiagram .phone-question";
}

// The heights measured in the test page before the node name was added.
export function getOldBlockHeights(): Record<string, number> {
    return { B_A: 55.59, [getLongName()]: 55.59, Q_ASK: 64 };
}

export async function openSidePath() {
    await executeExpression("document.querySelector('#phoneDiagram [data-open-toggle]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
}

export async function selectYesAnswer() {
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_ASK_YES"]').click()`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null");
}

export async function dispatchMouseClickOnElement(selector: string) {
    const center = await executeExpression<{ x: number; y: number }>(`(() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        element.scrollIntoView({ block: 'nearest' });
        const box = element.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    })()`);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await waitForRender();
}
