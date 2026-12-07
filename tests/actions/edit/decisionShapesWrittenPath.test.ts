import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { loadFixture } from "./decisionShapesFixture.ts";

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

function registerDecisionShapeWrittenPathTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_written_path_keeps_each_decision_in_its_own_shape", assertWrittenPathKeepsEachDecisionInItsOwnShape);
}

describe("decision shapes written path", registerDecisionShapeWrittenPathTests);
