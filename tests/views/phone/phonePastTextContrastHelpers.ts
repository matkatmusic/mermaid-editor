import { executeExpression, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";

function getDiagramHeaderLines() {
    return [
        "flowchart TD",
        "  classDef blue fill:#79d4fb,stroke:#000000",
        "  classDef pink fill:#fc00ff,stroke:#000000",
        "  classDef yellow fill:#ffff00,stroke:#000000",
    ];
}

function getDiagramNodeLines() {
    return [
        '  B_A["Read the `code` first"]',
        '  B_B["Say what you see"]',
        '  Q_ASK{"Do they agree?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_END["End"]',
    ];
}

function getDiagramClassAndEdgeLines() {
    return [
        "  class B_A blue",
        "  class B_B pink",
        "  class Q_ASK yellow",
        '  %% ==props==: {"blockId":"Q_ASK","note":"Wait for the answer"}',
        "  B_A --> B_B --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
        "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    ];
}

export function getDiagramWithColoredBlocks() {
    return [...getDiagramHeaderLines(), ...getDiagramNodeLines(), ...getDiagramClassAndEdgeLines(), ""].join("\n");
}

export async function openDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-past-text.mmd', ${JSON.stringify(getDiagramWithColoredBlocks())})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
    // The note starts closed; its button opens it.
    await executeExpression("document.querySelector('#phoneDiagram .phone-note-mark').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-note') !== null");
}

export async function openAnsweredDiagram() {
    await openDiagram();
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_ASK_YES"]').click()`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null");
}
