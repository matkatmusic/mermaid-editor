import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getSource() {
    return ["flowchart TD", '  B_ONE["One"]', "  classDef red fill:#ff0000,stroke:#000000"].join("\n");
}

function getBadNames() {
    return ["a b", "a,b", "a:b", 'a"b'];
}

function getGoodNames() {
    return ["high-level", "my_class", "my.class"];
}

async function openClassesWindow() {
    await executeExpression("document.getElementById('classEditorDialog').close(); document.getElementById('classesDialog').close()");
    await resetEditorFixture();
    await setEditorSource(getSource());
    await waitForRender();
    await executeExpression("document.getElementById('classesMenuBtn').click()");
}

async function setNewClassName(name: string) {
    await openClassesWindow();
    await executeExpression("document.getElementById('classesNewBtn').click()");
    await executeExpression(`(() => { const input = document.getElementById('classEditorName'); input.value = ${JSON.stringify(name)}; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
}

async function executeCreate() {
    await executeExpression("document.getElementById('classEditorCreateBtn').click()");
    await executeExpression("window.editorActionPromise");
}

function readNewClassError() {
    return executeExpression<string>("document.getElementById('classEditorError').textContent");
}

async function setRenameName(name: string) {
    await openClassesWindow();
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-name'); input.value = ${JSON.stringify(name)}; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
}

// The element directly under the row of the first class.
function readRenameError() {
    return executeExpression<string>("document.querySelector('#classesList .classes-row').nextElementSibling.textContent");
}

async function applyRename() {
    await executeExpression("document.querySelector('#classesList .classes-name').dispatchEvent(new Event('change', { bubbles: true }))");
    await executeExpression("window.editorActionPromise");
}

function readSource() {
    return executeExpression<string>("codeBox.value");
}

async function assertBadTypedNameShowsTheReason() {
    for (const name of getBadNames()) {
        await setNewClassName(name);
        assert.match(await readNewClassError(), /A class name can not have/, name);
    }
}

async function assertCreateWithBadNameWritesNothing() {
    for (const name of getBadNames()) {
        await setNewClassName(name);
        await executeCreate();
        assert.equal(await readSource(), getSource(), name);
        assert.match(await readNewClassError(), /A class name can not have/, name);
        assert.equal(await executeExpression("document.getElementById('classEditorDialog').open"), true, name);
    }
}

async function assertGoodNamesShowNoReasonAndAreWritten() {
    for (const name of getGoodNames()) {
        await setNewClassName(name);
        assert.equal(await readNewClassError(), "", name);
        await executeCreate();
        assert.ok((await readSource()).includes(`classDef ${name} fill:`), name);
    }
}

async function assertBadRenameShowsTheReasonAndWritesNothing() {
    for (const name of getBadNames()) {
        await setRenameName(name);
        assert.match(await readRenameError(), /A class name can not have/, name);
        await applyRename();
        assert.equal(await readSource(), getSource(), name);
        assert.match(await readRenameError(), /A class name can not have/, name);
    }
}

async function assertGoodRenameShowsNoReasonAndIsWritten() {
    for (const name of getGoodNames()) {
        await setRenameName(name);
        assert.equal(await readRenameError(), "", name);
        await applyRename();
        assert.ok((await readSource()).includes(`classDef ${name} fill:`), name);
    }
}

function registerClassNameErrorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_bad_typed_name_shows_the_reason_while_the_user_types", assertBadTypedNameShowsTheReason);
    test("test_create_with_a_bad_name_writes_nothing_and_keeps_the_window_open", assertCreateWithBadNameWritesNothing);
    test("test_good_names_show_no_reason_and_are_written", assertGoodNamesShowNoReasonAndAreWritten);
    test("test_a_bad_rename_shows_the_reason_under_the_row_and_writes_nothing", assertBadRenameShowsTheReasonAndWritesNothing);
    test("test_a_good_rename_shows_no_reason_and_is_written", assertGoodRenameShowsNoReasonAndIsWritten);
}

describe("class name error", registerClassNameErrorTests);
