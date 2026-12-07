import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitForRender } from "../cdp.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../real-input.ts";
import { getBody,loadSource, readSourceLines } from "./nodeSizeHelpers.ts";

function filterPropsLines(lines: string[]): string[] {
    const propsLines: string[] = [];
    for (const line of lines) {
        const isPropsLine = line.includes("==props==");
        if (isPropsLine)
            propsLines.push(line);
    }
    return propsLines;
}

async function readPropsLines(): Promise<string[]> {
    const lines = await readSourceLines();
    return filterPropsLines(lines);
}

async function fetchDiagramNames(): Promise<string[]> {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`);
    return await response.json() as string[];
}

async function fetchDiagramSource(name: string): Promise<string> {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`);
    return await response.text();
}

function findPathName(names: string[]): string {
    for (const name of names) {
        const isPathName = name.includes("-path-");
        if (isPathName)
            return name;
    }
    throw new Error(`No path diagram in ${JSON.stringify(names)}`);
}

async function assertSetNodeSizeWritesOneSizeLineAndUndoTakesItAway() {
    await loadSource(getBody());
    await executeExpression("window.setNodeSize('B_START', 400, 120); window.editorActionPromise");
    // await waitMilliseconds(500);
    const lines = await readSourceLines();
    assert.equal(filterPropsLines(lines).length, 1);
    // const metadataIndex = lines.indexOf("%%%%====");
    // assert.ok(lines.indexOf("%% ==size==: B_START 400 120") < metadataIndex, lines.join("|"));
    assert.equal(lines[lines.indexOf('  B_START["Start"]') - 1], '  %% ==props==: {"blockId":"B_START","width":400,"height":120}', lines.join("|"));
    await executeExpression("window.setNodeSize('B_START', 500, 150); window.editorActionPromise");
    // await waitMilliseconds(500);
    const resized = await readPropsLines();
    assert.deepEqual(resized, ['  %% ==props==: {"blockId":"B_START","width":500,"height":150}']);
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    // await waitMilliseconds(500);
    const undone = await readPropsLines();
    assert.deepEqual(undone, ['  %% ==props==: {"blockId":"B_START","width":400,"height":120}']);
}

async function assertRemovingANodeRemovesItsSizeLine() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_END","width":400,"height":120}\n%% ==props==: {"blockId":"B_START","width":300,"height":90}`);
    await dispatchMouseClickOnNode("B_END");
    // await waitMilliseconds(300);
    await executeExpression("window.removeBlock(); window.editorActionPromise");
    // await waitMilliseconds(500);
    const sizeLines = await readPropsLines();
    assert.deepEqual(sizeLines, ['%% ==props==: {"blockId":"B_START","width":300,"height":90}']);
}

async function assertRenamingANodeRenamesItsSizeLine() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_END","width":400,"height":120}`);
    await dispatchMouseClickOnNode("B_END");
    // await waitMilliseconds(300);
    await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
    for (const character of "FINISH")
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
    const sizeLines = await readPropsLines();
    assert.deepEqual(sizeLines, ['%% ==props==: {"blockId":"B_FINISH","width":400,"height":120}']);
}

async function assertSearchingTheTextOfASizeLineSelectsItsNode() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_END","width":400,"height":120}`);
    await executeExpression("window.selectEditorNode(null)");
    await executeExpression(`(() => { const input = document.getElementById('searchInput'); input.value = '"width":400,"height":120'; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    // await waitMilliseconds(500);
    await waitForRender();
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), "B_END");
}

async function assertAWrittenPathCopiesTheSizeLinesOfTheNodesInThePathOnly() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_START","width":300,"height":90}\n%% ==props==: {"blockId":"Q_CHOICE_A_N","width":200,"height":80}\n%% ==props==: {"blockId":"Q_CHOICE_A_Y","width":220,"height":70}`);
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_A_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    // await waitMilliseconds(500);
    await waitForExpression(`document.getElementById('status').textContent.startsWith('Wrote ')`);
    // const names: string[] = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`).then((response) => response.json());
    const names = await fetchDiagramNames();
    const pathName = findPathName(names);
    assert.ok(pathName, JSON.stringify(names));
    const pathSource = await fetchDiagramSource(pathName);
    const sizeLines = filterPropsLines(pathSource.split("\n"));
    // assert.deepEqual(sizeLines, ['  %% ==props==: {"blockId":"B_START","width":300,"height":90}', '  %% ==props==: {"blockId":"Q_CHOICE_A_Y","width":220,"height":70}'], pathSource);
    // The path file copies each props line as the source writes it.
    assert.deepEqual(sizeLines, ['%% ==props==: {"blockId":"B_START","width":300,"height":90}', '%% ==props==: {"blockId":"Q_CHOICE_A_Y","width":220,"height":70}'], pathSource);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_set_node_size_writes_one_size_line_and_undo_takes_it_away", assertSetNodeSizeWritesOneSizeLineAndUndoTakesItAway);
    test("test_removing_a_node_removes_its_size_line", assertRemovingANodeRemovesItsSizeLine);
    test("test_renaming_a_node_renames_its_size_line", assertRenamingANodeRenamesItsSizeLine);
    test("test_searching_the_text_of_a_size_line_selects_its_node", assertSearchingTheTextOfASizeLineSelectsItsNode);
    test("test_a_written_path_copies_the_size_lines_of_the_nodes_in_the_path_only", assertAWrittenPathCopiesTheSizeLinesOfTheNodesInThePathOnly);
}

if (import.meta.main) {
    main();
}
