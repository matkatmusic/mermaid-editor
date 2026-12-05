import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";

interface WhileWritingState {
    isReadOnly: boolean;
    walkBackInert: boolean;
    nodeTextInert: boolean;
}

function getLoopEdges(): string[][] {
    return [
        ["B_START", "Q_ASK"],
        ["Q_ASK", "Q_CHOICE_ASK_YES"],
        ["Q_CHOICE_ASK_YES", "B_END"],
        ["Q_ASK", "Q_CHOICE_ASK_NO"],
        ["Q_CHOICE_ASK_NO", "Q_ASK"],
    ];
}

async function listPathIdsInBrowser(edges: string[][]): Promise<string[][]> {
    // const paths = await executeExpression(`JSON.stringify(listAllPathIds(${JSON.stringify(edges)}))`).then(JSON.parse);
    const json = await executeExpression<string>(`JSON.stringify(listAllPathIds(${JSON.stringify(edges)}))`);
    return JSON.parse(json) as string[][];
}

async function writeDiagramText(name: string, source: string) {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`, { method: "PUT", body: source });
}

async function readDiagramText(name: string): Promise<string> {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`);
    return response.text();
}

async function listDiagramNames(): Promise<string[]> {
    // const names: string[] = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`).then((r) => r.json());
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams`);
    return (await response.json()) as string[];
}

async function readStateWhileWriting(): Promise<WhileWritingState> {
    // const whileWriting = await executeExpression("document.getElementById('exportAllPathsBtn').click(), JSON.stringify({ isReadOnly: document.getElementById('code').readOnly, walkBackInert: !!document.getElementById('walkBackBtn').closest('[inert]'), nodeTextInert: !!document.getElementById('nodeTextInput').closest('[inert]') })").then(JSON.parse);
    const json = await executeExpression<string>("document.getElementById('exportAllPathsBtn').click(), JSON.stringify({ isReadOnly: codeBox.readOnly, walkBackInert: !!document.getElementById('walkBackBtn').closest('[inert]'), nodeTextInert: !!document.getElementById('nodeTextInput').closest('[inert]') })");
    return JSON.parse(json) as WhileWritingState;
}

async function resetDefaultDiagram() {
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

function getLoopDemoSource(): string {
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
        "  Q_CHOICE_ASK_NO --> Q_ASK",
    ].join("\n") + "\n";
}

function getLabelDemoSource(): string {
    return [
        "flowchart LR",
        '  %% ==props==: {"blockId":"B_START","alignment":"left","note":"kept note"}',
        '  B_START["Start"]',
        '  Q_ASK{"Done?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  B_END["End"]',
        "  B_START --> Q_ASK",
        '  Q_ASK -- "agreed" --> Q_CHOICE_ASK_YES',
        "  Q_CHOICE_ASK_YES --> B_END",
        "",
    ].join("\n");
}

async function assertListAllPathIdsUsesEachEdgeOncePerPathAndLoopsBackToADecision() {
    // Scenario: "No" loops back to the decision, so that path then takes the other answer.
    const paths = await listPathIdsInBrowser(getLoopEdges());
    assert.deepEqual(paths, [
        ["B_START", "Q_ASK", "Q_CHOICE_ASK_YES", "B_END"],
        ["B_START", "Q_ASK", "Q_CHOICE_ASK_NO", "Q_ASK", "Q_CHOICE_ASK_YES", "B_END"],
    ]);
}

async function assertListAllPathIdsListsPathsFromEveryStartNode() {
    // Scenario: two start nodes with no incoming edge; paths from both are listed.
    const edges = [
        ["B_FIRST", "B_FIRST_END"],
        ["B_SECOND", "B_SECOND_END"],
    ];
    const paths = await listPathIdsInBrowser(edges);
    assert.deepEqual(paths, [
        ["B_FIRST", "B_FIRST_END"],
        ["B_SECOND", "B_SECOND_END"],
    ]);
}

async function assertExportedFilesAreNumberedAndStatusReportsTheCount() {
    // Step: one file per path, numbered from 0, and the status line reports the count.
    const names = await listDiagramNames();
    const pathNames: string[] = [];
    for (const name of names) {
        const isPathFile = name.startsWith("loop-demo-path-");
        if (isPathFile)
            pathNames.push(name);
    }
    assert.deepEqual(pathNames, ["loop-demo-path-0.mmd", "loop-demo-path-1.mmd"]);
    assert.equal(await executeExpression("document.getElementById('status').textContent"), "Wrote 2 paths");
    // assert.equal(await executeExpression("document.getElementById('code').readOnly"), false);
    assert.equal(await executeExpression("codeBox.readOnly"), false);
}

async function assertExportAllPathsButtonWritesOneNumberedFilePerPath() {
    // Scenario: the test server saves into its temp DIAGRAMS_DIR copy, so the real diagrams stay untouched.
    await writeDiagramText("loop-demo.mmd", getLoopDemoSource());
    await executeExpression("loadDiagram('loop-demo.mmd')");
    // Step: the click locks the source editor and node text input, and leaves Walk back usable, until writing stops.
    const whileWriting = await readStateWhileWriting();
    assert.deepEqual(whileWriting, { isReadOnly: true, walkBackInert: false, nodeTextInert: true });
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
    await assertExportedFilesAreNumberedAndStatusReportsTheCount();
    // Step: the looping path lists both answers it took.
    const loopPath = await readDiagramText("loop-demo-path-1.mmd");
    assert.ok(loopPath.startsWith("%% Decisions made:\n%%   Done? -> No\n%%   Done? -> Yes\nflowchart TD\n"), loopPath);
    // Step: put the default diagram back for later tests.
    await resetDefaultDiagram();
}

async function assertExportedPathKeepsPropsLinesArrowLabelsAndDirection() {
    await writeDiagramText("label-demo.mmd", getLabelDemoSource());
    await executeExpression("loadDiagram('label-demo.mmd')");
    await executeExpression("document.getElementById('exportAllPathsBtn').click()");
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
    const pathSource = await readDiagramText("label-demo-path-0.mmd");
    assert.ok(pathSource.includes("flowchart LR\n"), pathSource);
    assert.ok(pathSource.includes('"alignment":"left","note":"kept note"'), pathSource);
    assert.ok(pathSource.includes('Q_ASK -- "agreed" --> Q_CHOICE_ASK_YES'), pathSource);
    // Step: put the default diagram back for later tests.
    await resetDefaultDiagram();
}

function registerPathExportAllTests() {
    registerBrowserHooks(import.meta.url);
    test("test_list_all_path_ids_uses_each_edge_once_per_path_and_loops_back_to_a_decision", assertListAllPathIdsUsesEachEdgeOncePerPathAndLoopsBackToADecision);
    test("test_list_all_path_ids_lists_paths_from_every_start_node", assertListAllPathIdsListsPathsFromEveryStartNode);
    test("test_export_all_paths_button_writes_one_numbered_file_per_path", assertExportAllPathsButtonWritesOneNumberedFilePerPath);
    test("test_exported_path_keeps_props_lines_arrow_labels_and_direction", assertExportedPathKeepsPropsLinesArrowLabelsAndDirection);
}

describe("path export all", registerPathExportAllTests);
