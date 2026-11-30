import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { CHOICE_REMOVAL_REFUSAL } from "../../../source/model/editor-types.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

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

test("test_each_inspector_action_button_shows_a_picture_and_no_text", async () => {
    const buttons = await readButtonsOfEachBlockKind();
    assert.ok(buttons.length > 0);
    for (const button of buttons) {
        assert.ok(button.pictureWidth >= 16 && button.pictureHeight >= 16, `${button.title}: ${button.pictureWidth} x ${button.pictureHeight}px`);
        assert.equal(button.text, "");
    }
});

test("test_each_inspector_action_button_names_its_action_in_a_tooltip", async () => {
    const buttons = await readButtonsOfEachBlockKind();
    for (const button of buttons) {
        assert.ok(button.title.length > 0);
        // assert.equal(button.name, button.title);
        // A disabled delete button of a choice says why it is off.
        if (button.title !== CHOICE_REMOVAL_REFUSAL)
            assert.equal(button.name, button.title);
    }
});

test("test_the_walk_back_button_shows_a_picture_and_names_its_action", async () => {
    await resetEditorFixture();
    await dispatchNodeClick("Q_Q1");
    const json = await executeExpression<string>(`(() => {
        const button = document.getElementById('walkBackBtn');
        return JSON.stringify({ hasPicture: button.querySelector('svg') !== null, text: button.textContent.trim(), name: button.getAttribute('aria-label'), titleStart: button.title.slice(0, 10) });
    })()`);
    assert.deepEqual(JSON.parse(json), { hasPicture: true, text: "", name: "Walk back", titleStart: "Walk back:" });
});

test("test_the_removal_preview_buttons_keep_their_words", async () => {
    await resetEditorFixture();
    const json = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#nodeInspectorRemovalPreview button')].slice(0, 3).map((button) => button.textContent))");
    assert.deepEqual(JSON.parse(json), ["Next replacement path", "Confirm removal", "Cancel removal"]);
});

test("test_two_different_actions_never_show_the_same_picture", async () => {
    const buttons = await readButtonsOfEachBlockKind();
    // const titles = new Set(buttons.map((button) => button.title));
    // The name is the action; a disabled button has the reason as its title.
    const names = new Set(buttons.map((button) => button.name));
    const drawings = new Set(buttons.map((button) => button.drawing));
    // assert.equal(drawings.size, titles.size);
    assert.equal(drawings.size, names.size);
});
