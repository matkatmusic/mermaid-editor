import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

export function getThreeBlocksSource() {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

export function getTwoParentsSource() {
    return 'flowchart TD\n  B_X["X"]\n  B_Y["Y"]\n  B_M["M"]\n  B_X --> B_M\n  B_Y --> B_M';
}

export function buildLongChain(length: number) {
    const declarations: string[] = [];
    const edges: string[] = [];
    for (let index = 0; index < length; index++) {
        declarations.push(`  B_N${index}["N${index}"]`);
        const hasNextBlock = index < length - 1;
        if (hasNextBlock) {
            edges.push(`  B_N${index} --> B_N${index + 1}`);
        }
    }
    return ["flowchart TD", ...declarations, ...edges].join("\n");
}

export async function initShortcutTest(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // The page lives across tests, so forget the decision an earlier test stopped on.
    await executeExpression("selectEditorNode(null); currentDecisionId = null");
}

export async function installDefaultPreventedKeydownRecorder() {
    // The app listener was added first, so a later listener sees whether the app called preventDefault.
    await executeExpression(`window.defaultPreventedKeys = [];
    if (!window.isRecordingKeydown) {
      window.isRecordingKeydown = true;
      document.addEventListener('keydown', (event) => window.defaultPreventedKeys.push(event.defaultPrevented), false);
    }`);
}
