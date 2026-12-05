import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

// In the .mmd file, #96; is a backtick and the three-backtick lines are the fences.
function getFence() {
    return "#96;#96;#96;";
}
function getReportedId() {
    return "B_LIST_FILES_TO_SET_STATE_OF";
}
function getReportedLine() {
    return 'B_LIST_FILES_TO_SET_STATE_OF["Build the events from the JSONLs and the repo, and the list of every file that the JSONLs name.  This step also identifies every event that is considered a beacon.<br/>#96;#96;#96;<br/>events = buildEvents();<br/>filesToSetStateOf = [];<br/>for( file in filesToReconstruct ) {<br/>    if( !jsonls.names(file) ) {<br/>        continue; //the git checkout of C gives its state<br/>    }<br/>    filesToSetStateOf.add(file);<br/>}<br/>files = filesToSetStateOf;<br/>#96;#96;#96;"]';
}
// A level gives the block a badge, as in the file of the bug report.
async function loadNodeLine(nodeLine: string, id: string = "B_ONE") {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", `  %% ==props==: {"blockId":"${id}","level":5}`, `  ${nodeLine}`].join("\n"));
}
function buildNodeLineEndingWith(lastCodeLine: string) {
    const fence = getFence();
    return `B_ONE["${["Intro", fence, "go()", lastCodeLine, fence].join("<br/>")}"]`;
}
async function readLastCodeLine(codeSelector: string) {
    const codeText = await executeExpression<string>(`document.querySelector('${codeSelector}').innerText`);
    return codeText.split("\n").at(-1);
}
async function readLastMainCodeLine(id: string) {
    return await readLastCodeLine(`#diagram g.node[id*="flowchart-${id}-"] code`);
}
async function readLastPhoneCodeLine(id: string) {
    await dispatchMouseClickOnNode(id);
    return await readLastCodeLine(`#phoneDiagram [data-node-id="${id}"] code`);
}
async function assertMainDiagramDrawsLastSemicolonOfReportedCodeBlock() {
    // Load exactly the reported block.
    await loadNodeLine(getReportedLine(), getReportedId());
    // The last code line in the main diagram keeps its semicolon.
    assert.equal(await readLastMainCodeLine(getReportedId()), "files = filesToSetStateOf;");
}
async function assertPhoneViewDrawsLastSemicolonOfReportedCodeBlock() {
    // Load exactly the reported block.
    await loadNodeLine(getReportedLine(), getReportedId());
    // The last code line in the phone view keeps its semicolon.
    assert.equal(await readLastPhoneCodeLine(getReportedId()), "files = filesToSetStateOf;");
}
async function assertMainDiagramDrawsLastSemicolonWhenCodeBlockStartsWithLessThanSign() {
    // No level: the encoded "<" right after the code tag style also starts the fault.
    await resetEditorFixture();
    const fence = getFence();
    await setEditorSource(["flowchart TD", `  B_ONE["${["Intro", fence, "<tag>", "done = true;", fence].join("<br/>")}"]`].join("\n"));
    assert.equal(await readLastMainCodeLine("B_ONE"), "done = true;");
}
async function assertMainDiagramDrawsLastCodeLine(lastCodeLine: string) {
    await loadNodeLine(buildNodeLineEndingWith(lastCodeLine));
    assert.equal(await readLastMainCodeLine("B_ONE"), lastCodeLine);
}
async function assertPhoneViewDrawsLastCodeLine(lastCodeLine: string) {
    await loadNodeLine(buildNodeLineEndingWith(lastCodeLine));
    assert.equal(await readLastPhoneCodeLine("B_ONE"), lastCodeLine);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_main_diagram_draws_the_last_semicolon_of_the_reported_code_block", assertMainDiagramDrawsLastSemicolonOfReportedCodeBlock);
    test("test_the_phone_view_draws_the_last_semicolon_of_the_reported_code_block", assertPhoneViewDrawsLastSemicolonOfReportedCodeBlock);
    test("test_the_main_diagram_draws_the_last_semicolon_when_a_code_block_starts_with_a_less_than_sign", assertMainDiagramDrawsLastSemicolonWhenCodeBlockStartsWithLessThanSign);
    for (const lastCodeLine of ["done = true;", "go(done);", "};"]) {
        test(`test_the_main_diagram_draws_a_last_code_line_${lastCodeLine}`, assertMainDiagramDrawsLastCodeLine.bind(null, lastCodeLine));
        test(`test_the_phone_view_draws_a_last_code_line_${lastCodeLine}`, assertPhoneViewDrawsLastCodeLine.bind(null, lastCodeLine));
    }
}

if (import.meta.main) {
    main();
}
