import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithOneClassPerClassDef, buildSourceWithCreatedClass, buildSourceWithRenamedClass } from "./classDefLines.ts";

function assertCreatedClassIsAddedAfterLastUncommentedClassDef() {
    const source = ['classDef a fill:#000000', '%% classDef b fill:#111111', 'A --> B'].join('\n');
    assert.equal(buildSourceWithCreatedClass(source, 'c', '#ff0000', '#00ff00'), ['classDef a fill:#000000', 'classDef c fill:#ff0000,stroke:#00ff00', '%% classDef b fill:#111111', 'A --> B'].join('\n'));
}

function assertRenamedClassChangesClassDefAndAssignmentsButNotComments() {
    const source = ['classDef a fill:#000000', 'class N1 a', '%% class N2 a'].join('\n');
    assert.equal(buildSourceWithRenamedClass(source, 'a', 'z'), ['classDef z fill:#000000', 'class N1 z', '%% class N2 a'].join('\n'));
}

test("test_a_created_class_is_added_after_the_last_uncommented_class_def", assertCreatedClassIsAddedAfterLastUncommentedClassDef);

test("test_a_renamed_class_changes_its_class_def_and_assignments_but_not_comments", assertRenamedClassChangesClassDefAndAssignmentsButNotComments);

function assertSeveralNamesBecomeOneClassDefForEachName() {
    const source = ['flowchart TD', '  classDef red,blue fill:#ff0000,stroke:#000000', '  %% classDef a,b fill:#000000', '  classDef one  fill:#ffffff ;'].join('\n');
    assert.equal(buildSourceWithOneClassPerClassDef(source), ['flowchart TD', '  classDef red fill:#ff0000,stroke:#000000', '  classDef blue fill:#ff0000,stroke:#000000', '  %% classDef a,b fill:#000000', '  classDef one  fill:#ffffff ;'].join('\n'));
}

function assertCommaWithEmptyNameIsNotChanged() {
    const source = '  classDef a, b fill:#ff0000';
    assert.equal(buildSourceWithOneClassPerClassDef(source), source);
}

test("test_a_class_def_with_several_names_becomes_one_class_def_for_each_name", assertSeveralNamesBecomeOneClassDefForEachName);

test("test_a_class_def_with_a_comma_and_an_empty_name_is_not_changed", assertCommaWithEmptyNameIsNotChanged);

// Disabled for task #127: tests that only check source text are not wanted.
// import { readFileSync } from "node:fs";
// import { join } from "node:path";
//
// const source = readFileSync(join(import.meta.dirname, "class-source.ts"), "utf8");
//
// test("test_class_source_comments_out_a_deleted_class_def_instead_of_removing_it", () => {
//   assert.ok(source.includes("export function buildSourceWithDeletedClass(source: string, name: string) {"));
//   assert.ok(source.includes("result.push(`%% ${line.trim()}`);"));
// });
