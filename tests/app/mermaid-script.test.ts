import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { patchMermaidScript } from "../../source/app/mermaid-script.ts";

// A small stand-in for the library: it has the settings reader and counts the deep copies.
const FAKE_LIBRARY = `
let Lne = { theme: "default", flowchart: { padding: 8 }, secure: ["a"] };
let deepCopies = 0;
const Kh = (target, source) => { deepCopies++; return structuredClone(source); };
const i = (fn) => fn;
const ri=i(()=>Kh({},Lne),"getConfig");
return { read: ri, replace: (next) => { Lne = next; }, countDeepCopies: () => deepCopies };
`;

interface FakeSettings {
    theme: string;
    flowchart: { padding: number };
    secure: string[];
}

interface FakeLibrary {
    read: () => FakeSettings;
    replace: (next: FakeSettings) => void;
    countDeepCopies: () => number;
}

function loadPatchedFakeLibrary(): FakeLibrary {
    return new Function(patchMermaidScript(FAKE_LIBRARY))() as FakeLibrary;
}

test("test_the_patched_reader_makes_one_deep_copy_for_many_reads", () => {
    const library = loadPatchedFakeLibrary();
    library.read();
    library.read();
    library.read();
    assert.equal(library.countDeepCopies(), 1);
});

test("test_the_patched_reader_drops_its_kept_copy_when_the_settings_are_replaced", () => {
    const library = loadPatchedFakeLibrary();
    library.read();
    library.replace({ theme: "dark", flowchart: { padding: 4 }, secure: [] });
    assert.deepEqual(library.read(), { theme: "dark", flowchart: { padding: 4 }, secure: [] });
    assert.equal(library.countDeepCopies(), 2);
});

test("test_a_reader_that_writes_into_its_settings_does_not_change_the_next_read", () => {
    const library = loadPatchedFakeLibrary();
    const first = library.read();
    first.theme = "changed";
    first.flowchart.padding = 99;
    first.secure.push("changed");
    assert.deepEqual(library.read(), { theme: "default", flowchart: { padding: 8 }, secure: ["a"] });
});

test("test_patching_a_library_without_the_settings_reader_throws", () => {
    assert.throws(() => patchMermaidScript("const ri = () => 1;"), /found 0 times/);
});

test("test_patching_a_library_with_two_settings_readers_throws", () => {
    assert.throws(() => patchMermaidScript(FAKE_LIBRARY + FAKE_LIBRARY), /found 2 times/);
});

test("test_the_installed_mermaid_library_has_the_settings_reader", () => {
    const librarySource = readFileSync(join(process.cwd(), "node_modules/mermaid/dist/mermaid.min.js"), "utf8");
    assert.notEqual(patchMermaidScript(librarySource), librarySource);
});
