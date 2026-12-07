import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithClassColors, buildSourceWithClassLevelColor, buildSourceWithClassLevelsToggle, buildSourceWithoutClassLevelKeys } from "./classDefStyles.ts";
import { getLevelColorKeys, parseClassDefs } from "./classLines.ts";

function getClassLine(): string {
    return '  classDef pink fill:#f8c8c8,stroke:#c62828';
}

function getTwoFillsLine(): string {
    return '  classDef plain fill:#d9ff1a,stroke:#000000,fill:#3370ff';
}

function assertLevelsToggleOffWritesTheKeyOnTheClassLine(): void {
    const classLine = getClassLine();
    assert.equal(buildSourceWithClassLevelsToggle(classLine, 'pink', false), `${classLine},levels:off`);
}

function assertLevelsToggleOnRemovesTheKeyAndKeepsTheLevelColors(): void {
    const classLine = getClassLine();
    assert.equal(buildSourceWithClassLevelsToggle(`${classLine},levels:off,level5:#ffffff`, 'pink', true), `${classLine},level5:#ffffff`);
}

function assertLevelsToggleLeavesOtherClassesUnchanged(): void {
    const classLine = getClassLine();
    const source = `${classLine}\n  classDef blue fill:#0000ff`;
    assert.equal(buildSourceWithClassLevelsToggle(source, 'pink', false), `${classLine},levels:off\n  classDef blue fill:#0000ff`);
}

function assertParseClassDefsReadsTheLevelsToggle(): void {
    const classLine = getClassLine();
    assert.equal(parseClassDefs(`${classLine},levels:off`)[0].isLevelsOff, true);
    assert.equal(parseClassDefs(classLine)[0].isLevelsOff, undefined);
}

function assertTheDrawingTextHasNoLevelsToggle(): void {
    const classLine = getClassLine();
    assert.equal(buildSourceWithoutClassLevelKeys(`flowchart TD\n${classLine},levels:off`), `flowchart TD\n${classLine}`);
}

function assertAPickedLevelColorGoesOnTheClassLine(): void {
    const classLine = getClassLine();
    assert.equal(buildSourceWithClassLevelColor(classLine, 'pink', getLevelColorKeys().Lowest, '#000000'), `${classLine},level1:#000000`);
}

function assertASecondPickReplacesTheLevelColor(): void {
    const classLine = getClassLine();
    assert.equal(buildSourceWithClassLevelColor(`${classLine},level5:#111111`, 'pink', getLevelColorKeys().Highest, '#222222'), `${classLine},level5:#222222`);
}

function assertAPickedLevelColorLeavesOtherClassesUnchanged(): void {
    const classLine = getClassLine();
    const source = `${classLine}\n  classDef blue fill:#0000ff`;
    assert.equal(buildSourceWithClassLevelColor(source, 'pink', getLevelColorKeys().Lowest, '#000000'), `${classLine},level1:#000000\n  classDef blue fill:#0000ff`);
}

function assertParseClassDefsReadsTheLevelColors(): void {
    const classLine = getClassLine();
    const [def] = parseClassDefs(`${classLine},level1:#000000,level5:#ffffff`);
    assert.equal(def.level1, '#000000');
    assert.equal(def.level5, '#ffffff');
}

function assertTheDrawingTextHasNoLevelColors(): void {
    const classLine = getClassLine();
    // assert.equal(buildSourceWithoutClassLevelColors(`flowchart TD\n${classLine},level1:#000000,level5:#ffffff`), `flowchart TD\n${classLine}`);
    assert.equal(buildSourceWithoutClassLevelKeys(`flowchart TD\n${classLine},level1:#000000,level5:#ffffff`), `flowchart TD\n${classLine}`);
}

function assertALevelColorEditKeepsBothFillValuesOfAClassLine(): void {
    const twoFillsLine = getTwoFillsLine();
    assert.equal(buildSourceWithClassLevelColor(twoFillsLine, 'plain', getLevelColorKeys().Lowest, '#abcdef'), `${twoFillsLine},level1:#abcdef`);
}

function assertAColorEditChangesOnlyTheLastFillValueOfAClassLine(): void {
    const twoFillsLine = getTwoFillsLine();
    assert.equal(buildSourceWithClassColors(twoFillsLine, 'plain', '#111111', '#222222'), '  classDef plain fill:#d9ff1a,stroke:#222222,fill:#111111');
}

function assertLevelsToggleOffKeepsBothFillValuesOfAClassLine(): void {
    const twoFillsLine = getTwoFillsLine();
    assert.equal(buildSourceWithClassLevelsToggle(twoFillsLine, 'plain', false), `${twoFillsLine},levels:off`);
}

function assertTheDrawingTextHasNoLevelColorThatTheClassLineHasTwoTimes(): void {
    const classLine = getClassLine();
    assert.equal(buildSourceWithoutClassLevelKeys(`${classLine},level1:#000000,level1:#ffffff`), classLine);
}

function assertAColorEditKeepsAStylePartWithNoColon(): void {
    const line = '  classDef dash stroke-dasharray:5\\,5,fill:#000000,stroke:#000000';
    assert.equal(buildSourceWithClassColors(line, 'dash', '#111111', '#222222'), '  classDef dash stroke-dasharray:5\\,5,fill:#111111,stroke:#222222');
}

test("test_levels_toggle_off_writes_the_key_on_the_class_line", assertLevelsToggleOffWritesTheKeyOnTheClassLine);
test("test_levels_toggle_on_removes_the_key_and_keeps_the_level_colors", assertLevelsToggleOnRemovesTheKeyAndKeepsTheLevelColors);
test("test_levels_toggle_leaves_other_classes_unchanged", assertLevelsToggleLeavesOtherClassesUnchanged);
test("test_parse_class_defs_reads_the_levels_toggle", assertParseClassDefsReadsTheLevelsToggle);
test("test_the_drawing_text_has_no_levels_toggle", assertTheDrawingTextHasNoLevelsToggle);
test("test_a_picked_level_color_goes_on_the_class_line", assertAPickedLevelColorGoesOnTheClassLine);
test("test_a_second_pick_replaces_the_level_color", assertASecondPickReplacesTheLevelColor);
test("test_a_picked_level_color_leaves_other_classes_unchanged", assertAPickedLevelColorLeavesOtherClassesUnchanged);
test("test_parse_class_defs_reads_the_level_colors", assertParseClassDefsReadsTheLevelColors);
test("test_the_drawing_text_has_no_level_colors", assertTheDrawingTextHasNoLevelColors);
test("test_a_level_color_edit_keeps_both_fill_values_of_a_class_line", assertALevelColorEditKeepsBothFillValuesOfAClassLine);
test("test_a_color_edit_changes_only_the_last_fill_value_of_a_class_line", assertAColorEditChangesOnlyTheLastFillValueOfAClassLine);
test("test_levels_toggle_off_keeps_both_fill_values_of_a_class_line", assertLevelsToggleOffKeepsBothFillValuesOfAClassLine);
test("test_the_drawing_text_has_no_level_color_that_the_class_line_has_two_times", assertTheDrawingTextHasNoLevelColorThatTheClassLineHasTwoTimes);
test("test_a_color_edit_keeps_a_style_part_with_no_colon", assertAColorEditKeepsAStylePartWithNoColon);
