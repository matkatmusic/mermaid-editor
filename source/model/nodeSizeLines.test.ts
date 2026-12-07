import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSourceWithNodeSize, buildSourceWithoutNodeSize } from "./node-size-lines.ts";

function getBaseSource(): string {
    return ['flowchart TD', '  B_A["A"]', '  B_B["B"]', '  B_A --> B_B'].join('\n');
}

function getASizeLine(): string {
    return '%% ==props==: {"blockId":"B_A","width":352,"height":154}';
}

function getASmallSizeLine(): string {
    return '%% ==props==: {"blockId":"B_A","width":100,"height":100}';
}

function getBSizeLine(): string {
    return '%% ==props==: {"blockId":"B_B","width":200,"height":200}';
}

// test("test_build_size_line_writes_the_format_the_parser_reads", () => {
//   assert.equal(buildSizeLine('B_A', 352, 154), '%% ==size==: B_A 352 154');
// });

function test_build_source_with_node_size_adds_the_line_above_the_declaration(): void {
    const expected = ['flowchart TD', `  ${getASizeLine()}`, '  B_A["A"]', '  B_B["B"]', '  B_A --> B_B'].join('\n');
    assert.equal(buildSourceWithNodeSize(getBaseSource(), 'B_A', 352, 154), expected);
}
test("test_build_source_with_node_size_adds_the_line_above_the_declaration", test_build_source_with_node_size_adds_the_line_above_the_declaration);

function test_build_source_with_node_size_replaces_the_line_of_the_same_node_and_keeps_the_others(): void {
    const source = `${getBaseSource()}\n${getASmallSizeLine()}\n${getBSizeLine()}`;
    const expected = ['flowchart TD', `  ${getASizeLine()}`, '  B_A["A"]', '  B_B["B"]', '  B_A --> B_B', getBSizeLine()].join('\n');
    assert.equal(buildSourceWithNodeSize(source, 'B_A', 352, 154), expected);
}
test("test_build_source_with_node_size_replaces_the_line_of_the_same_node_and_keeps_the_others", test_build_source_with_node_size_replaces_the_line_of_the_same_node_and_keeps_the_others);

function test_build_source_without_node_size_drops_only_the_line_of_that_node(): void {
    const source = `${getBaseSource()}\n${getASmallSizeLine()}\n${getBSizeLine()}`;
    assert.equal(buildSourceWithoutNodeSize(source, 'B_A'), `${getBaseSource()}\n${getBSizeLine()}`);
}
test("test_build_source_without_node_size_drops_only_the_line_of_that_node", test_build_source_without_node_size_drops_only_the_line_of_that_node);
