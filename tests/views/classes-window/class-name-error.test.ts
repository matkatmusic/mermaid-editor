import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const SOURCE = ["flowchart TD", '  B_ONE["One"]', "  classDef red fill:#ff0000,stroke:#000000"].join("\n");

async function openClassesWindow() {
    await executeExpression("document.getElementById('classEditorDialog').close(); document.getElementById('classesDialog').close()");
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    await waitForRender();
    await executeExpression("document.getElementById('classesMenuBtn').click()");
}

async function typeNewClassName(name: string) {
    await openClassesWindow();
    await executeExpression("document.getElementById('classesNewBtn').click()");
    await executeExpression(`(() => { const input = document.getElementById('classEditorName'); input.value = ${JSON.stringify(name)}; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
}

async function clickCreate() {
    await executeExpression("document.getElementById('classEditorCreateBtn').click()");
    await executeExpression("window.editorActionPromise");
}

function readNewClassError() {
    return executeExpression<string>("document.getElementById('classEditorError').textContent");
}

async function typeRename(name: string) {
    await openClassesWindow();
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-name'); input.value = ${JSON.stringify(name)}; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
}

// The element directly under the row of the first class.
function readRenameError() {
    return executeExpression<string>("document.querySelector('#classesList .classes-row').nextElementSibling.textContent");
}

async function commitRename() {
    await executeExpression("document.querySelector('#classesList .classes-name').dispatchEvent(new Event('change', { bubbles: true }))");
    await executeExpression("window.editorActionPromise");
}

function readSource() {
    return executeExpression<string>("codeBox.value");
}

test("test_a_bad_typed_name_shows_the_reason_while_the_user_types", async () => {
    for (const name of ["a b", "a,b", "a:b", 'a"b']) {
        await typeNewClassName(name);
        assert.match(await readNewClassError(), /A class name can not have/, name);
    }
});

test("test_create_with_a_bad_name_writes_nothing_and_keeps_the_window_open", async () => {
    for (const name of ["a b", "a,b", "a:b", 'a"b']) {
        await typeNewClassName(name);
        await clickCreate();
        assert.equal(await readSource(), SOURCE, name);
        assert.match(await readNewClassError(), /A class name can not have/, name);
        assert.equal(await executeExpression("document.getElementById('classEditorDialog').open"), true, name);
    }
});

test("test_good_names_show_no_reason_and_are_written", async () => {
    for (const name of ["high-level", "my_class", "my.class"]) {
        await typeNewClassName(name);
        assert.equal(await readNewClassError(), "", name);
        await clickCreate();
        assert.ok((await readSource()).includes(`classDef ${name} fill:`), name);
    }
});

test("test_a_bad_rename_shows_the_reason_under_the_row_and_writes_nothing", async () => {
    for (const name of ["a b", "a,b", "a:b", 'a"b']) {
        await typeRename(name);
        assert.match(await readRenameError(), /A class name can not have/, name);
        await commitRename();
        assert.equal(await readSource(), SOURCE, name);
        assert.match(await readRenameError(), /A class name can not have/, name);
    }
});

test("test_a_good_rename_shows_no_reason_and_is_written", async () => {
    for (const name of ["high-level", "my_class", "my.class"]) {
        await typeRename(name);
        assert.equal(await readRenameError(), "", name);
        await commitRename();
        assert.ok((await readSource()).includes(`classDef ${name} fill:`), name);
    }
});
