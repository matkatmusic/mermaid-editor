import { test } from "node:test";
import assert from "node:assert/strict";
// import { buildSourceWithClassLevelColor, buildSourceWithoutClassLevelColors } from "./class-source.ts";
// import { buildSourceWithClassLevelColor, buildSourceWithClassLevelsToggle, buildSourceWithoutClassLevelKeys } from "./class-source.ts";
// import { buildSourceWithClassLevelColor, buildSourceWithClassLevelsToggle, buildSourceWithOneClassPerClassDef, buildSourceWithoutClassLevelKeys } from "./class-source.ts";
// import { buildSourceWithClassLinesForClassMarks } from "./class-source.ts";
import { buildSourceWithAssignedClass, buildSourceWithClassLinesForClassMarks } from "./class-source.ts";
import { buildSourceWithClassColors, buildSourceWithClassLevelColor,buildSourceWithClassLevelsToggle, buildSourceWithOneClassPerClassDef, buildSourceWithoutClassLevelKeys } from "./class-source.ts";
import { LevelColorKey, parseClassDefs } from "./class-lines.ts";

const CLASS_LINE = '  classDef pink fill:#f8c8c8,stroke:#c62828';

test("test_a_class_def_with_several_names_becomes_one_class_def_for_each_name", () => {
    const source = ['flowchart TD', '  classDef red,blue fill:#ff0000,stroke:#000000', '  %% classDef a,b fill:#000000', '  classDef one  fill:#ffffff ;'].join('\n');
    assert.equal(buildSourceWithOneClassPerClassDef(source), ['flowchart TD', '  classDef red fill:#ff0000,stroke:#000000', '  classDef blue fill:#ff0000,stroke:#000000', '  %% classDef a,b fill:#000000', '  classDef one  fill:#ffffff ;'].join('\n'));
});

test("test_a_class_def_with_a_comma_and_an_empty_name_is_not_changed", () => {
    const source = '  classDef a, b fill:#ff0000';
    assert.equal(buildSourceWithOneClassPerClassDef(source), source);
});

test("test_levels_toggle_off_writes_the_key_on_the_class_line", () => {
    assert.equal(buildSourceWithClassLevelsToggle(CLASS_LINE, 'pink', false), `${CLASS_LINE},levels:off`);
});

test("test_levels_toggle_on_removes_the_key_and_keeps_the_level_colors", () => {
    assert.equal(buildSourceWithClassLevelsToggle(`${CLASS_LINE},levels:off,level5:#ffffff`, 'pink', true), `${CLASS_LINE},level5:#ffffff`);
});

test("test_levels_toggle_leaves_other_classes_unchanged", () => {
    const source = `${CLASS_LINE}\n  classDef blue fill:#0000ff`;
    assert.equal(buildSourceWithClassLevelsToggle(source, 'pink', false), `${CLASS_LINE},levels:off\n  classDef blue fill:#0000ff`);
});

test("test_parse_class_defs_reads_the_levels_toggle", () => {
    assert.equal(parseClassDefs(`${CLASS_LINE},levels:off`)[0].isLevelsOff, true);
    assert.equal(parseClassDefs(CLASS_LINE)[0].isLevelsOff, undefined);
});

test("test_the_drawing_text_has_no_levels_toggle", () => {
    assert.equal(buildSourceWithoutClassLevelKeys(`flowchart TD\n${CLASS_LINE},levels:off`), `flowchart TD\n${CLASS_LINE}`);
});

test("test_a_picked_level_color_goes_on_the_class_line", () => {
    assert.equal(buildSourceWithClassLevelColor(CLASS_LINE, 'pink', LevelColorKey.Lowest, '#000000'), `${CLASS_LINE},level1:#000000`);
});

test("test_a_second_pick_replaces_the_level_color", () => {
    assert.equal(buildSourceWithClassLevelColor(`${CLASS_LINE},level5:#111111`, 'pink', LevelColorKey.Highest, '#222222'), `${CLASS_LINE},level5:#222222`);
});

test("test_a_picked_level_color_leaves_other_classes_unchanged", () => {
    const source = `${CLASS_LINE}\n  classDef blue fill:#0000ff`;
    assert.equal(buildSourceWithClassLevelColor(source, 'pink', LevelColorKey.Lowest, '#000000'), `${CLASS_LINE},level1:#000000\n  classDef blue fill:#0000ff`);
});

test("test_parse_class_defs_reads_the_level_colors", () => {
    const [def] = parseClassDefs(`${CLASS_LINE},level1:#000000,level5:#ffffff`);
    assert.equal(def.level1, '#000000');
    assert.equal(def.level5, '#ffffff');
});

test("test_the_drawing_text_has_no_level_colors", () => {
    // assert.equal(buildSourceWithoutClassLevelColors(`flowchart TD\n${CLASS_LINE},level1:#000000,level5:#ffffff`), `flowchart TD\n${CLASS_LINE}`);
    assert.equal(buildSourceWithoutClassLevelKeys(`flowchart TD\n${CLASS_LINE},level1:#000000,level5:#ffffff`), `flowchart TD\n${CLASS_LINE}`);
});

const TWO_FILLS_LINE = '  classDef plain fill:#d9ff1a,stroke:#000000,fill:#3370ff';

test("test_a_level_color_edit_keeps_both_fill_values_of_a_class_line", () => {
    assert.equal(buildSourceWithClassLevelColor(TWO_FILLS_LINE, 'plain', LevelColorKey.Lowest, '#abcdef'), `${TWO_FILLS_LINE},level1:#abcdef`);
});

test("test_a_color_edit_changes_only_the_last_fill_value_of_a_class_line", () => {
    assert.equal(buildSourceWithClassColors(TWO_FILLS_LINE, 'plain', '#111111', '#222222'), '  classDef plain fill:#d9ff1a,stroke:#222222,fill:#111111');
});

test("test_levels_toggle_off_keeps_both_fill_values_of_a_class_line", () => {
    assert.equal(buildSourceWithClassLevelsToggle(TWO_FILLS_LINE, 'plain', false), `${TWO_FILLS_LINE},levels:off`);
});

test("test_the_drawing_text_has_no_level_color_that_the_class_line_has_two_times", () => {
    assert.equal(buildSourceWithoutClassLevelKeys(`${CLASS_LINE},level1:#000000,level1:#ffffff`), CLASS_LINE);
});

test("test_a_color_edit_keeps_a_style_part_with_no_colon", () => {
    const line = '  classDef dash stroke-dasharray:5\\,5,fill:#000000,stroke:#000000';
    assert.equal(buildSourceWithClassColors(line, 'dash', '#111111', '#222222'), '  classDef dash stroke-dasharray:5\\,5,fill:#111111,stroke:#222222');
});

test("test_a_class_mark_on_an_arrow_end_becomes_a_class_line", () => {
    assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::red --> B_B'), '  B_A --> B_B\nclass B_A red');
});

test("test_two_class_marks_with_one_name_become_one_class_line", () => {
    assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::my.class-.->B_B:::my.class'), '  B_A-.->B_B\nclass B_A,B_B my.class');
});

test("test_a_class_mark_on_its_own_line_and_after_a_block_text_becomes_a_class_line", () => {
    const source = '  B_A["a"]:::red\n  Q_B{{"b"}}\n  Q_B:::blue';
    assert.equal(buildSourceWithClassLinesForClassMarks(source), '  B_A["a"]\n  Q_B{{"b"}}\n  Q_B\nclass B_A red\nclass Q_B blue');
});

test("test_three_colons_in_a_text_or_a_comment_are_not_a_class_mark", () => {
    const source = '  B_A["x:::red"]\n  B_B[y:::red]\n  B_A -->|z:::red| B_B\n  %% B_A:::red';
    assert.equal(buildSourceWithClassLinesForClassMarks(source), source);
});

// The user ruled that a block with two color names gives an error, so no name wins.
// test("test_a_class_line_wins_over_a_class_mark_of_the_same_block", () => {
//     assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::red\n  class B_A blue'), '  B_A\n  class B_A blue');
// });

test("test_a_block_with_two_color_names_keeps_its_class_marks", () => {
    for (const source of ['  B_A:::red\n  class B_A blue', '  B_A:::red --> B_B\n  B_A:::blue'])
        assert.equal(buildSourceWithClassLinesForClassMarks(source), source);
});

test("test_a_class_mark_with_the_name_of_the_class_line_is_removed", () => {
    assert.equal(buildSourceWithClassLinesForClassMarks('  B_A:::red\n  class B_A red'), '  B_A\n  class B_A red');
});

test("test_giving_a_block_a_class_removes_its_class_mark", () => {
    assert.equal(buildSourceWithAssignedClass('  B_A:::red --> B_B:::red', 'B_A', 'blue'), '  B_A --> B_B:::red\nclass B_A blue');
});

// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";
//
// const source = readFileSync(join(import.meta.dirname, "class-source.ts"), "utf8");
//
// test("test_class_source_comments_out_a_deleted_class_def_instead_of_removing_it", () => {
//   assert.ok(source.includes("export function buildSourceWithDeletedClass(source: string, name: string) {"));
//   assert.ok(source.includes("result.push(`%% ${line.trim()}`);"));
// });
