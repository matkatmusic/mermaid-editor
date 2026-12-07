import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../../tests/browserHarness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../../tests/cdp.ts";

function getTwoPathSource(): string {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_ASK{"Done?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_END["End"]',
        "  B_START --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES",
        "  Q_CHOICE_ASK_YES --> B_END",
        "  Q_ASK --> Q_CHOICE_ASK_NO",
        "  Q_CHOICE_ASK_NO --> B_END",
    ].join("\n") + "\n";
}

async function executeExportAllPathsOfTwoPathDiagram() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/two-path-demo.mmd`, { method: "PUT", body: getTwoPathSource() });
    await executeExpression("loadDiagram('two-path-demo.mmd')");
    await executeExpression("document.getElementById('viewOptionsMenu').open = true");
    await executeExpression("document.getElementById('exportAllPathsBtn').click()");
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
}

async function getTwoPathDemoPathNames(): Promise<string[]> {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`);
    const names = (await response.json()) as string[];
    const pathNames: string[] = [];
    for (const name of names) {
        const isTwoPathDemoPath = name.startsWith("two-path-demo-path-");
        if (isTwoPathDemoPath) {
            pathNames.push(name);
        }
    }
    return pathNames;
}

async function assertExportAllPathsWritesOneFilePerPathAndReportsTheCount() {
    // Scenario: clicking Export all paths on a diagram with two paths writes two files.
    await executeExportAllPathsOfTwoPathDiagram();
    const pathNames = await getTwoPathDemoPathNames();
    assert.deepEqual(pathNames,["two-path-demo-path-0.mmd", "two-path-demo-path-1.mmd"]);
    assert.equal(await executeExpression("document.getElementById('status').textContent"), "Wrote 2 paths");
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

async function assertExportAllPathsClosesTheViewOptionsMenu() {
    // Scenario: after the click the View options menu is closed.
    await executeExportAllPathsOfTwoPathDiagram();
    assert.equal(await executeExpression("document.getElementById('viewOptionsMenu').open"), false);
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

async function assertExportAllPathsEnablesTheDiagramControlsAgainWhenItEnds() {
    // Scenario: the controls that the export locks are usable again when the export ends.
    await executeExportAllPathsOfTwoPathDiagram();
    assert.equal(await executeExpression("document.getElementById('newBtn').disabled"), false);
    assert.equal(await executeExpression("nodeActions.inert"), false);
    assert.equal(await executeExpression("codeBox.readOnly"), false);
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_export_all_paths_writes_one_file_per_path_and_reports_the_count", assertExportAllPathsWritesOneFilePerPathAndReportsTheCount);
    test("test_export_all_paths_closes_the_view_options_menu", assertExportAllPathsClosesTheViewOptionsMenu);
    test("test_export_all_paths_enables_the_diagram_controls_again_when_it_ends", assertExportAllPathsEnablesTheDiagramControlsAgainWhenItEnds);
}

if (import.meta.main) {
    main();
}
