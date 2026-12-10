import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";
import { CHOICE_REMOVAL_REFUSAL } from "../../../source/model/editorTypes.ts";
import { getActionIcons } from "../../../source/views/inspector/actionIcons.ts";


interface ShownButton {
    title: string;
    name: string | null;
    text: string;
    pictureWidth: number;
    pictureHeight: number;
    drawing: string;
}

// One block of each kind in the editor fixture: together they show every inspector action.
async function readButtonsOfEachBlockKind(): Promise<ShownButton[]> {
    await resetEditorFixture();
    const buttons: ShownButton[] = [];
    for (const id of ["B_LetGo", "Q_CHOICE_Q1_NEW2", "Q_Q1"]) {
        await dispatchNodeClick(id);
        const json = await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorActions button')].map((button) => {
            const picture = button.querySelector('svg');
            const box = picture?.getBoundingClientRect();
            return { title: button.title, name: button.getAttribute('aria-label'), text: button.textContent.trim(), pictureWidth: box?.width ?? 0, pictureHeight: box?.height ?? 0, drawing: picture?.innerHTML ?? '' };
        }))`);
        buttons.push(...JSON.parse(json) as ShownButton[]);
    }
    return buttons;
}



async function assertTheRemovalPreviewButtonsKeepTheirWords(): Promise<void> {
    await resetEditorFixture();
    const json = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#nodeInspectorRemovalPreview button')].slice(0, 3).map((button) => button.textContent))");
    assert.deepEqual(JSON.parse(json), ["Next replacement path", "Confirm removal", "Cancel removal"]);
}

function registerActionIconsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_removal_preview_buttons_keep_their_words", assertTheRemovalPreviewButtonsKeepTheirWords);
}

describe("action icons", registerActionIconsTests);

