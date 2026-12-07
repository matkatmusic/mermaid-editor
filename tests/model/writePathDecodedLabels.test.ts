import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../cdp.ts";
import { executeExpression, waitForExpression, waitForRender } from "../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../editor-helpers.ts";

function buildSource(): string {
    return [
        "flowchart TD",
        "  B_START[\"Start\"]",
        "  Q_A{\"Does #96;x#96; say #quot;hi#quot;?\"}",
        "  Q_CHOICE_A_Y[\"Yes #96;y#96;\"]",
        "  Q_CHOICE_A_N[\"No\"]",
        "  B_END[\"End\"]",
        "  B_START --> Q_A",
        "  Q_A --> Q_CHOICE_A_Y",
        "  Q_A --> Q_CHOICE_A_N",
        "  Q_CHOICE_A_Y --> B_END",
        "  Q_CHOICE_A_N --> B_END",
    ].join("\n");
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

async function assertDecisionCommentLinesInAWrittenPathShowRealBackticksAndQuotes() {
    // Scenario: labels hold #96; and #quot; in the file; the path file comment must show ` and ".
    await resetEditorFixture();
    await setEditorSource(buildSource());
    // await waitMilliseconds(500);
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
    assert.ok(pathSource.startsWith('%% Decisions made:\n%%   Does `x` say "hi"? -> Yes `y`\nflowchart TD\n'), pathSource);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_decision_comment_lines_in_a_written_path_show_real_backticks_and_quotes", assertDecisionCommentLinesInAWrittenPathShowRealBackticksAndQuotes);
}

if (import.meta.main) {
    main();
}
