import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editorHelpers.ts";

// Disabled with the tests below: top-level code is not allowed. Re-enable inside a describe() block.

// The shown buttons of the picture button row, from left to right.
async function listShownButtonsLeftToRight(nodeId: string): Promise<string[]> {
    const source = 'flowchart TD\n  B_A["A"]\n  Q_ASK{"Ask?"}\n  Q_CHOICE_ASK_YES["yes"]\n  B_END["end"]\n  B_A --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES\n  Q_CHOICE_ASK_YES --> B_END';
    await resetEditorFixture();
    await setEditorSource(source);
    await selectEditorNode(nodeId);
    return JSON.parse(await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorButtonsRow button')]
        .filter((button) => button.getClientRects().length > 0)
        .sort((first, second) => first.getBoundingClientRect().left - second.getBoundingClientRect().left)
        .map((button) => button.dataset.action ?? button.id))`));
}

// Disabled: the user removed these inspector buttons (commented out since 4a46576); tests/views/main-diagram/action-menu.test.ts covers the right-click menu items.
