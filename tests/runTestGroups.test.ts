import { test } from "node:test";
import assert from "node:assert/strict";
import { isIsolatedTestSource, splitTestFilesIntoGroups } from "./run-test-groups.ts";

function assertIsIsolatedTestSourceFindsFilesThatReplaceModulesOrGlobals() {
    // Step: a file that replaces a module or a global must run in its own global object.
    assert.equal(isIsolatedTestSource('mock.module("../app/dom.ts", () => ({}));'), true);
    assert.equal(isIsolatedTestSource("globalThis.fetch = fakeFetch;"), true);
    assert.equal(isIsolatedTestSource('Reflect.set(globalThis, "document", fakeDocument);'), true);
    assert.equal(isIsolatedTestSource('Object.defineProperty(globalThis, "navigator", { value: {} });'), true);
    assert.equal(isIsolatedTestSource("const globalScope = globalThis as unknown as Record<string, unknown>;"), true);
    // Step: a read of a global replaces nothing.
    assert.equal(isIsolatedTestSource("const isSame = globalThis.document === previousDocument;"), false);
    // Step: a browser file assigns globals only inside page text, so it keeps the shared server and Chrome.
    assert.equal(isIsolatedTestSource("registerBrowserHooks(import.meta.url); globalThis.mermaid = pageMermaid;"), false);
}

test("test_isIsolatedTestSource_finds_files_that_replace_modules_or_globals", assertIsIsolatedTestSourceFindsFilesThatReplaceModulesOrGlobals);

function assertSplitTestFilesIntoGroupsPutsEachFileInExactlyOneGroup() {
    const testFiles = ["a.test.ts", "b.test.ts", "c.test.ts", "d.test.ts", "e.test.ts"];
    // Step: split five files into three groups.
    const groups = splitTestFilesIntoGroups(testFiles, 3);
    // Step: the files go to the groups in turn, so no file is lost or repeated.
    assert.deepEqual(groups, [["a.test.ts", "d.test.ts"], ["b.test.ts", "e.test.ts"], ["c.test.ts"]]);
}

test("test_splitTestFilesIntoGroups_puts_each_file_in_exactly_one_group", assertSplitTestFilesIntoGroupsPutsEachFileInExactlyOneGroup);
