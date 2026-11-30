import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForEditorAction, waitForExpression, waitMilliseconds } from "../../cdp.ts";
// import { dispatchNodeClick, openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchNodeClick, openEditorDrawer, stopTypingBurst } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME, SCROLL_FIXTURE_NAME } from "../../fixtures.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);
test.afterEach(stopTypingBurst);

const buildDiagram = (levelColor: string) => [
    'flowchart TD',
    '  %% ==props==: {"blockId":"B_ONE","level":3,"note":"a note"}',
    '  B_ONE["One"]',
    '  B_TWO["Two"]',
    '  B_ONE --> B_TWO',
    `  classDef Pink fill:#ffc0cb,stroke:#000000,level1:${levelColor},level5:${levelColor}`,
    '  class B_ONE Pink',
].join('\n');

function writeFixtureOnDisk(source: string) {
    return fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source });
}

// A loaded file has a save target, so each click also rewrites the view lines at the end of the text.
async function openDiagramAndCountDraws() {
    await writeFixtureOnDisk(buildDiagram("#00ff00"));
    await executeAndWaitForRender(() => executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`));
    await executeExpression(`(() => {
        window.__originalMermaidRender ??= mermaid.render;
        window.__drawCount = 0;
        mermaid.render = (...args) => {
            window.__drawCount++;
            return window.__originalMermaidRender.apply(mermaid, args);
        };
    })()`);
}

function readDrawCount() {
    return executeExpression<number>("window.__drawCount");
}

function readLabel(id: string) {
    return executeExpression<string>(`document.querySelector('#diagram [id*="flowchart-${id}-"] .nodeLabel').textContent.trim()`);
}

function readFill(id: string) {
    return executeExpression<string>(`getComputedStyle(document.querySelector('#diagram [id*="flowchart-${id}-"]').querySelector('rect, path, polygon')).fill`);
}

function clickAndWait(id: string) {
    return executeAndWaitForRender(() => dispatchNodeClick(id));
}

test("test_a_click_on_two_blocks_draws_nothing_new", async () => {
    await openDiagramAndCountDraws();
    await clickAndWait("B_ONE");
    await clickAndWait("B_TWO");
    assert.equal(await readDrawCount(), 0);
});

test("test_a_click_without_a_new_draw_moves_the_selected_look_the_inspector_the_phone_view_and_the_source_selection", async () => {
    await openDiagramAndCountDraws();
    await clickAndWait("B_ONE");
    await clickAndWait("B_TWO");
    // Step: only the clicked block has the selected look.
    assert.deepEqual(await executeExpression(`[...document.querySelectorAll('#diagram .editor-selected')].map((el) => el.id.replace(/^.*flowchart-/, '').replace(/-\\d+$/, ''))`), ["B_TWO"]);
    // Step: the node inspector shows the text of the clicked block.
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Two");
    // Step: the phone view shows the clicked block.
    assert.equal(await executeExpression(`!!document.querySelector('#phoneDiagram [data-node-id="B_TWO"]')`), true);
    // Step: the source selection is the line of the clicked block.
    assert.equal(await executeExpression("codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd).trim()"), 'B_TWO["Two"]');
});

test("test_clicks_keep_one_notes_dot_and_the_same_level_color", async () => {
    await openDiagramAndCountDraws();
    const fillBeforeClicks = await readFill("B_ONE");
    await clickAndWait("B_ONE");
    await clickAndWait("B_TWO");
    await clickAndWait("B_ONE");
    assert.equal(await executeExpression("document.querySelectorAll('#diagram .note-dot').length"), 1);
    assert.equal(await readFill("B_ONE"), fillBeforeClicks);
});

test("test_a_text_edit_draws_once", async () => {
    await openDiagramAndCountDraws();
    await executeAndWaitForRender(() => executeExpression(`codeBox.value = codeBox.value.replace('"Two"', '"Changed"'); codeBox.dispatchEvent(new Event('input'))`));
    assert.equal(await readDrawCount(), 1);
    assert.equal(await readLabel("B_TWO"), "Changed");
});

test("test_a_new_level_color_draws_once_and_shows_the_color", async () => {
    await openDiagramAndCountDraws();
    // The level color keys are not in the text that goes to Mermaid.
    await executeAndWaitForRender(() => executeExpression(`codeBox.value = codeBox.value.replaceAll('#00ff00', '#0000ff'); codeBox.dispatchEvent(new Event('input'))`));
    assert.equal(await readDrawCount(), 1);
    assert.equal(await readFill("B_ONE"), "rgb(0, 0, 255)");
});

test("test_a_light_or_dark_switch_draws_once", async () => {
    await openDiagramAndCountDraws();
    await executeAndWaitForRender(() => executeExpression("document.getElementById('lightDarkModeBtn').click()"));
    assert.equal(await readDrawCount(), 1);
    await executeAndWaitForRender(() => executeExpression("document.getElementById('lightDarkModeBtn').click()"));
});

test("test_an_undo_draws_once", async () => {
    await openDiagramAndCountDraws();
    await clickAndWait("B_TWO");
    await executeExpression("window.addBlockAfter()");
    await waitForEditorAction();
    await executeExpression("window.__drawCount = 0");
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await readDrawCount(), 1);
});

test("test_open_file_draws_once", async () => {
    await openDiagramAndCountDraws();
    await executeAndWaitForRender(() => executeExpression(`loadDiagram(${JSON.stringify(SCROLL_FIXTURE_NAME)})`));
    assert.equal(await readDrawCount(), 1);
});

test("test_a_click_after_a_change_on_disk_shows_the_new_text", async () => {
    await openDiagramAndCountDraws();
    await writeFixtureOnDisk(buildDiagram("#00ff00").replace('"Two"', '"From disk"'));
    await waitForExpression(`document.querySelector('#diagram [id*="flowchart-B_TWO-"] .nodeLabel').textContent.trim() === 'From disk'`);
    await clickAndWait("B_TWO");
    assert.equal(await readLabel("B_TWO"), "From disk");
});

test("test_a_fast_return_to_the_drawn_text_drops_the_draw_that_is_not_done", async () => {
    await openDiagramAndCountDraws();
    await executeExpression(`(() => {
        const countedRender = mermaid.render;
        mermaid.render = async (...args) => {
            const result = await countedRender.apply(mermaid, args);
            await new Promise((resolve) => setTimeout(resolve, 150));
            return result;
        };
        const drawnText = codeBox.value;
        codeBox.value = drawnText.replace('"Two"', '"Too late"');
        codeBox.dispatchEvent(new Event('input'));
        codeBox.value = drawnText;
        codeBox.dispatchEvent(new Event('input'));
    })()`);
    await waitMilliseconds(1000);
    assert.equal(await readLabel("B_TWO"), "Two");
});
