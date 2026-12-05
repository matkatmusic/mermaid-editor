import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, send, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, send, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";

function getNodeLines(): string[] {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_DIAMOND{"Diamond?"}',
        '  Q_HEX{{"Hex } and }} ?"}}',
        '  Q_CHOICE_DIAMOND_YES["Yes"]',
        '  Q_CHOICE_DIAMOND_NO["No"]',
        '  Q_CHOICE_HEX_YES["Yes"]',
        '  Q_CHOICE_HEX_NO["No"]',
        '  B_END["End"]',
    ];
}

function getSource(): string {
    const edgeLines = [
        "  B_START --> Q_DIAMOND",
        "  Q_DIAMOND --> Q_CHOICE_DIAMOND_YES --> Q_HEX",
        "  Q_DIAMOND --> Q_CHOICE_DIAMOND_NO --> B_END",
        "  Q_HEX --> Q_CHOICE_HEX_YES --> B_END",
        "  Q_HEX --> Q_CHOICE_HEX_NO --> B_END",
    ];
    return [...getNodeLines(), ...edgeLines].join("\n");
}

async function loadFixture() {
    await resetEditorFixture();
    await setEditorSource(getSource());
    // await waitMilliseconds(600);
}

async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}

async function setNodeTextAndPressEnter(id: string, text: string) {
    await dispatchMouseClickOnNode(id);
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    await send("Input.insertText", { text });
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
}

async function countShapePoints(id: string): Promise<number> {
    return executeExpression(`document.querySelector('#diagram g.node[id*="flowchart-${id}-"] polygon').points.numberOfItems`);
}

async function assertHexagonAndDiamondRenderWithDifferentShapes() {
    await loadFixture();
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await countShapePoints("Q_DIAMOND"), 4);
    assert.equal(await countShapePoints("Q_HEX"), 6);
}

async function assertNodeTextSaveKeepsDiamondDecisionDiamond() {
    await loadFixture();
    await setNodeTextAndPressEnter("Q_DIAMOND","Diamond } now?");
    assert.ok((await readSourceLines()).includes('  Q_DIAMOND{"Diamond } now?"}'));
}

async function assertNodeTextSaveKeepsHexagonDecisionHexagon() {
    await loadFixture();
    await setNodeTextAndPressEnter("Q_HEX","Hex }} now?");
    assert.ok((await readSourceLines()).includes('  Q_HEX{{"Hex }} now?"}}'));
}

async function assertRenameKeepsEachDecisionInItsOwnShape() {
    await loadFixture();
    for (const [id, expectedLine] of [["Q_DIAMOND", '  Q_DIAMOND2{"Diamond?"}'], ["Q_HEX", '  Q_HEX2{{"Hex } and }} ?"}}']]) {
        await dispatchMouseClickOnNode(id);
        await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
        await send("Input.insertText", { text: id.replace("Q_", "") + "2" });
        await dispatchKeyPress(KeyName.Enter);
        await executeExpression("window.editorActionPromise");
        // await waitMilliseconds(500);
        assert.ok((await readSourceLines()).includes(expectedLine), expectedLine);
    }
}

async function assertNewDecisionAfterBlockIsWrittenAsHexagon() {
    await loadFixture();
    await dispatchMouseClickOnNode("B_END");
    // await executeExpression("document.querySelector('#nodeInspectorActions [data-action=\"insert-decision-after\"]').click()");
    // await executeExpression("window.editorActionPromise");
    await triggerInspectorAction("insert-decision-after");
    // await waitMilliseconds(500);
    const sourceLines = await readSourceLines();
    const newDecisionLines: string[] = [];
    for (const line of sourceLines) {
        const isNewDecisionLine = line.includes('"New Decision"');
        if (isNewDecisionLine)
            newDecisionLines.push(line);
    }
    assert.equal(newDecisionLines.length, 1, newDecisionLines.join("|"));
    assert.match(newDecisionLines[0], /^  Q_[A-Za-z0-9_]+\{\{"New Decision"\}\}$/);
}

async function writePathThroughBothYesChoices() {
    for (const choiceId of ["Q_CHOICE_DIAMOND_YES", "Q_CHOICE_HEX_YES"]) {
        await executeExpression(`document.querySelector('#phoneDiagram [data-choose="${choiceId}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
        await waitForRender();
    }
    await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    // await waitMilliseconds(500);
    await waitForExpression("document.getElementById('status').textContent.startsWith('Wrote ')");
}

async function readLatestPathSource(): Promise<string> {
    // const names: string[] = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`).then((response) => response.json());
    const namesResponse = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`);
    const names = (await namesResponse.json()) as string[];
    const pathNames: string[] = [];
    for (const name of names) {
        const isPathName = name.includes("-path-");
        if (isPathName)
            pathNames.push(name);
    }
    pathNames.sort();
    const pathName = pathNames.pop()!;
    const pathSourceResponse = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${pathName}`);
    return pathSourceResponse.text();
}

async function assertWrittenPathKeepsEachDecisionInItsOwnShape() {
    await loadFixture();
    await writePathThroughBothYesChoices();
    const pathSource = await readLatestPathSource();
    assert.ok(pathSource.includes('  Q_DIAMOND{"Diamond?"}'), pathSource);
    assert.ok(pathSource.includes('  Q_HEX{{"Hex } and }} ?"}}'), pathSource);
}

function registerDecisionShapeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_hexagon_decision_and_a_diamond_decision_render_with_different_shapes", assertHexagonAndDiamondRenderWithDifferentShapes);
    test("test_node_text_save_keeps_a_diamond_decision_a_diamond", assertNodeTextSaveKeepsDiamondDecisionDiamond);
    test("test_node_text_save_keeps_a_hexagon_decision_a_hexagon", assertNodeTextSaveKeepsHexagonDecisionHexagon);
    test("test_rename_keeps_each_decision_in_its_own_shape", assertRenameKeepsEachDecisionInItsOwnShape);
    test("test_a_new_decision_after_a_block_is_written_as_a_hexagon", assertNewDecisionAfterBlockIsWrittenAsHexagon);
    test("test_a_written_path_keeps_each_decision_in_its_own_shape", assertWrittenPathKeepsEachDecisionInItsOwnShape);
}

describe("decision shapes", registerDecisionShapeTests);
