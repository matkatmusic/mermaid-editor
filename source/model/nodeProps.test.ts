import { test } from "node:test";
import assert from "node:assert/strict";

import { buildPropsLine, buildSourceWithNodeProps, parsePropsLine } from "./nodeProps.ts";
import { buildSourceWithNodeSize } from "./node-size-lines.ts";
import { buildSourceWithNodeAlign } from "./node-align.ts";
import { buildSourceWithCodeTags } from "./labelCode.ts";
import { parseEditorGraph } from "./editorGraphParse.ts";

function getBaseSource() {
    return 'flowchart TD\n  B_A["A"]';
}

function getFullProps() {
    return { blockId: 'B_A', alignment: 'top', justification: 'left', width: 240, height: 80, note: 'n' } as const;
}

function getFullLine() {
    return '%% ==props==: {"blockId":"B_A","alignment":"top","justification":"left","width":240,"height":80,"note":"n"}';
}

function getLevelLine() {
    return '%% ==props==: {"blockId":"B_USER_SELECTS_TIME","level":1}';
}

function test_build_props_line_writes_the_fields_in_one_json_line() {
    assert.equal(buildPropsLine({ note: 'n', height: 80, width: 240, justification: 'left', alignment: 'top', blockId: 'B_A' }), getFullLine());
}

function test_build_props_line_writes_only_the_fields_the_block_has() {
    assert.equal(buildPropsLine({ blockId: 'B_A', width: 240, height: 80, note: undefined }), '%% ==props==: {"blockId":"B_A","width":240,"height":80}');
}

function test_parse_props_line_reads_an_indented_line() {
    assert.deepEqual(parsePropsLine(`  ${getFullLine()}  `), getFullProps());
}

function test_parse_props_line_returns_nothing_for_other_comment_lines() {
    assert.equal(parsePropsLine('%% ==size==: B_A 352 154'), null);
}

function test_parse_note_text_with_commas_braces_and_quotes_survives_a_round_trip() {
    const note = 'Text, with {commas} and "quotes" and a \\ backslash';
    assert.equal(parsePropsLine(buildPropsLine({ blockId: 'B_A', note }))!.note, note);
}

function test_build_a_new_props_line_goes_directly_above_the_declaration() {
    assert.equal(buildSourceWithNodeProps(getBaseSource(), 'B_A', { note: 'n' }), 'flowchart TD\n  %% ==props==: {"blockId":"B_A","note":"n"}\n  B_A["A"]');
}

function test_remove_clearing_the_last_field_removes_the_props_line() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_A","note":"n"}\n  B_A["A"]';
    assert.equal(buildSourceWithNodeProps(source, 'B_A', { note: undefined }), getBaseSource());
}

function test_set_the_note_of_a_block_keeps_its_other_fields() {
    const fullLine = getFullLine();
    const source = `flowchart TD\n  ${fullLine}\n  B_A["A"]`;
    assert.equal(buildSourceWithNodeProps(source, 'B_A', { note: 'new' }), `flowchart TD\n  ${fullLine.replace('"n"}', '"new"}')}\n  B_A["A"]`);
}

function test_set_the_size_of_a_block_keeps_its_other_fields() {
    const fullLine = getFullLine();
    const source = `flowchart TD\n  ${fullLine}\n  B_A["A"]`;
    const expectedLine = fullLine.replace('"width":240,"height":80', '"width":300,"height":90');
    assert.equal(buildSourceWithNodeSize(source, 'B_A', 300, 90), `flowchart TD\n  ${expectedLine}\n  B_A["A"]`);
}

function test_set_the_alignment_of_a_block_keeps_its_other_fields() {
    const fullLine = getFullLine();
    const source = `flowchart TD\n  ${fullLine}\n  B_A["A"]`;
    const expectedLine = fullLine.replace('"alignment":"top","justification":"left"', '"alignment":"bottom","justification":"right"');
    assert.equal(buildSourceWithNodeAlign(source, 'B_A', 'right', 'bottom'), `flowchart TD\n  ${expectedLine}\n  B_A["A"]`);
}

function test_build_props_line_writes_the_level_after_the_block_id() {
    assert.equal(buildPropsLine({ note: 'n', level: 2, blockId: 'B_A' }), '%% ==props==: {"blockId":"B_A","level":2,"note":"n"}');
}

function test_build_a_hand_written_level_line_is_built_again_unchanged() {
    const levelLine = getLevelLine();
    assert.equal(buildPropsLine(parsePropsLine(levelLine)!), levelLine);
}

function test_set_the_note_of_a_block_keeps_its_level() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_A","level":2}\n  B_A["A"]';
    assert.equal(buildSourceWithNodeProps(source, 'B_A', { note: 'n' }), 'flowchart TD\n  %% ==props==: {"blockId":"B_A","level":2,"note":"n"}\n  B_A["A"]');
}

function test_remove_taking_the_level_away_removes_a_props_line_with_no_other_field() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_A","level":2}\n  B_A["A"]';
    assert.equal(buildSourceWithNodeProps(source, 'B_A', { level: undefined }), getBaseSource());
}

function test_parse_the_parsed_block_has_the_level_of_its_props_line() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_A","level":4}\n  B_A["A"]';
    assert.equal(parseEditorGraph(source).graph.nodes.get('B_A')!.level, 4);
}

function test_build_code_tags_leave_the_props_line_unchanged() {
    const line = buildPropsLine({ blockId: 'B_A', note: '```\\na\\nb\\n``` and `c`' });
    assert.equal(buildSourceWithCodeTags(`  ${line}`), `  ${line}`);
}

test("test_build_props_line_writes_the_fields_in_one_json_line", test_build_props_line_writes_the_fields_in_one_json_line);
test("test_build_props_line_writes_only_the_fields_the_block_has", test_build_props_line_writes_only_the_fields_the_block_has);
test("test_parse_props_line_reads_an_indented_line", test_parse_props_line_reads_an_indented_line);
test("test_parse_props_line_returns_nothing_for_other_comment_lines", test_parse_props_line_returns_nothing_for_other_comment_lines);
test("test_note_text_with_commas_braces_and_quotes_survives_a_round_trip", test_parse_note_text_with_commas_braces_and_quotes_survives_a_round_trip);
test("test_a_new_props_line_goes_directly_above_the_declaration", test_build_a_new_props_line_goes_directly_above_the_declaration);
test("test_clearing_the_last_field_removes_the_props_line", test_remove_clearing_the_last_field_removes_the_props_line);
test("test_setting_the_note_of_a_block_keeps_its_other_fields", test_set_the_note_of_a_block_keeps_its_other_fields);
test("test_setting_the_size_of_a_block_keeps_its_other_fields", test_set_the_size_of_a_block_keeps_its_other_fields);
test("test_setting_the_alignment_of_a_block_keeps_its_other_fields", test_set_the_alignment_of_a_block_keeps_its_other_fields);
test("test_build_props_line_writes_the_level_after_the_block_id", test_build_props_line_writes_the_level_after_the_block_id);
test("test_a_hand_written_level_line_is_built_again_unchanged", test_build_a_hand_written_level_line_is_built_again_unchanged);
test("test_setting_the_note_of_a_block_keeps_its_level", test_set_the_note_of_a_block_keeps_its_level);
test("test_taking_the_level_away_removes_a_props_line_with_no_other_field", test_remove_taking_the_level_away_removes_a_props_line_with_no_other_field);
test("test_the_parsed_block_has_the_level_of_its_props_line", test_parse_the_parsed_block_has_the_level_of_its_props_line);
test("test_code_tags_leave_the_props_line_unchanged", test_build_code_tags_leave_the_props_line_unchanged);
