/* eslint-disable check-file/filename-naming-convention -- the filename matches the mermaid-script.ts source file it tests, and a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { replaceMermaidSettingsReader } from "../../source/app/mermaid-script.ts";

// A small stand-in for the library: it has the settings reader and counts the deep copies.
function getFakeLibrarySource(): string {
    return `
let Lne = { theme: "default", flowchart: { padding: 8 }, secure: ["a"] };
let deepCopies = 0;
const Kh = (target, source) => { deepCopies++; return structuredClone(source); };
const i = (fn) => fn;
const ri=i(()=>Kh({},Lne),"getConfig");
return { read: ri, replace: (next) => { Lne = next; }, countDeepCopies: () => deepCopies };
`;
}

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
    return new Function(replaceMermaidSettingsReader(getFakeLibrarySource()))() as FakeLibrary;
}

function assertPatchedReaderMakesOneDeepCopyForManyReads(): void {
    const library = loadPatchedFakeLibrary();
    library.read();
    library.read();
    library.read();
    assert.equal(library.countDeepCopies(), 1);
}

function assertPatchedReaderDropsKeptCopyWhenSettingsAreReplaced(): void {
    const library = loadPatchedFakeLibrary();
    library.read();
    library.replace({ theme: "dark", flowchart: { padding: 4 }, secure: [] });
    assert.deepEqual(library.read(), { theme: "dark", flowchart: { padding: 4 }, secure: [] });
    assert.equal(library.countDeepCopies(), 2);
}

function assertReaderThatWritesIntoItsSettingsDoesNotChangeNextRead(): void {
    const library = loadPatchedFakeLibrary();
    const first = library.read();
    first.theme = "changed";
    first.flowchart.padding = 99;
    first.secure.push("changed");
    assert.deepEqual(library.read(), { theme: "default", flowchart: { padding: 8 }, secure: ["a"] });
}

function applyPatchToLibraryWithoutSettingsReader(): string {
    return replaceMermaidSettingsReader("const ri = () => 1;");
}

function assertPatchingLibraryWithoutSettingsReaderThrows(): void {
    assert.throws(applyPatchToLibraryWithoutSettingsReader, /found 0 times/);
}

function applyPatchToLibraryWithTwoSettingsReaders(): string {
    return replaceMermaidSettingsReader(getFakeLibrarySource() +getFakeLibrarySource());
}

function assertPatchingLibraryWithTwoSettingsReadersThrows(): void {
    assert.throws(applyPatchToLibraryWithTwoSettingsReaders, /found 2 times/);
}

function assertInstalledMermaidLibraryHasSettingsReader(): void {
    const librarySource = readFileSync(join(process.cwd(), "node_modules/mermaid/dist/mermaid.min.js"), "utf8");
    assert.notEqual(replaceMermaidSettingsReader(librarySource), librarySource);
}

test("test_the_patched_reader_makes_one_deep_copy_for_many_reads", assertPatchedReaderMakesOneDeepCopyForManyReads);
test("test_the_patched_reader_drops_its_kept_copy_when_the_settings_are_replaced", assertPatchedReaderDropsKeptCopyWhenSettingsAreReplaced);
test("test_a_reader_that_writes_into_its_settings_does_not_change_the_next_read", assertReaderThatWritesIntoItsSettingsDoesNotChangeNextRead);
test("test_patching_a_library_without_the_settings_reader_throws", assertPatchingLibraryWithoutSettingsReaderThrows);
test("test_patching_a_library_with_two_settings_readers_throws", assertPatchingLibraryWithTwoSettingsReadersThrows);
test("test_the_installed_mermaid_library_has_the_settings_reader", assertInstalledMermaidLibraryHasSettingsReader);
