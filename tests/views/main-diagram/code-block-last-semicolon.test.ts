import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { clickNodeWithMouse } from "../../real-input.ts";
registerBrowserHooks(import.meta.url, openEditorDrawer);
// In the .mmd file a backtick is #96; and a line break is <br/>; the three-backtick lines are the fences.
const FENCE = "#96;#96;#96;";
const REPORTED_ID = "B_LIST_FILES_TO_SET_STATE_OF";
const REPORTED_LINE = 'B_LIST_FILES_TO_SET_STATE_OF["Build the events from the JSONLs and the repo, and the list of every file that the JSONLs name.  This step also identifies every event that is considered a beacon.<br/>#96;#96;#96;<br/>events = buildEvents();<br/>filesToSetStateOf = [];<br/>for( file in filesToReconstruct ) {<br/>    if( !jsonls.names(file) ) {<br/>        continue; //the git checkout of C gives its state<br/>    }<br/>    filesToSetStateOf.add(file);<br/>}<br/>files = filesToSetStateOf;<br/>#96;#96;#96;"]';
// A level gives the block a badge, as in the file of the bug report.
async function loadNodeLine(nodeLine: string, id: string = "B_ONE") {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", `  %% ==props==: {"blockId":"${id}","level":5}`, `  ${nodeLine}`].join("\n"));
}
function buildNodeLineEndingWith(lastCodeLine: string) {
    return `B_ONE["${["Intro", FENCE, "go()", lastCodeLine, FENCE].join("<br/>")}"]`;
}
async function readLastCodeLine(codeSelector: string) {
    const codeText = await executeExpression<string>(`document.querySelector('${codeSelector}').innerText`);
    return codeText.split("\n").at(-1);
}
async function readLastMainCodeLine(id: string) {
    return await readLastCodeLine(`#diagram g.node[id*="flowchart-${id}-"] code`);
}
async function readLastPhoneCodeLine(id: string) {
    await clickNodeWithMouse(id);
    return await readLastCodeLine(`#phoneDiagram [data-node-id="${id}"] code`);
}
test("test_the_main_diagram_draws_the_last_semicolon_of_the_reported_code_block", async () => {
    // Load exactly the reported block.
    await loadNodeLine(REPORTED_LINE, REPORTED_ID);
    // The last code line in the main diagram keeps its semicolon.
    assert.equal(await readLastMainCodeLine(REPORTED_ID), "files = filesToSetStateOf;");
});
test("test_the_phone_view_draws_the_last_semicolon_of_the_reported_code_block", async () => {
    // Load exactly the reported block.
    await loadNodeLine(REPORTED_LINE, REPORTED_ID);
    // The last code line in the phone view keeps its semicolon.
    assert.equal(await readLastPhoneCodeLine(REPORTED_ID), "files = filesToSetStateOf;");
});
test("test_the_main_diagram_draws_the_last_semicolon_when_a_code_block_starts_with_a_less_than_sign", async () => {
    // No level: the encoded "<" right after the code tag style also starts the fault.
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", `  B_ONE["${["Intro", FENCE, "<tag>", "done = true;", FENCE].join("<br/>")}"]`].join("\n"));
    assert.equal(await readLastMainCodeLine("B_ONE"), "done = true;");
});
for (const lastCodeLine of ["done = true;", "go(done);", "};"]) {
    test(`test_the_main_diagram_draws_a_last_code_line_${lastCodeLine}`, async () => {
        await loadNodeLine(buildNodeLineEndingWith(lastCodeLine));
        assert.equal(await readLastMainCodeLine("B_ONE"), lastCodeLine);
    });
    test(`test_the_phone_view_draws_a_last_code_line_${lastCodeLine}`, async () => {
        await loadNodeLine(buildNodeLineEndingWith(lastCodeLine));
        assert.equal(await readLastPhoneCodeLine("B_ONE"), lastCodeLine);
    });
}
