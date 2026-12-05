import { test } from "node:test";
import assert from "node:assert/strict";
import { findClassDef, findClassOfNode, findClassStyleOfNode } from "./class-lookup.ts";

function getSource(): string {
    return [
        'flowchart TD',
        '  A --> B',
        '  classDef red fill:#f00,stroke:#000',
        '  classDef blue fill:#00f,stroke:#111',
        '  class A,B red',
        '  class B blue',
    ].join('\n');
}

function assertFindClassDefReturnsTheNamedClassDef(): void {
    // Step: ask for the classDef named blue. Check its fill.
    assert.equal(findClassDef(getSource(), 'blue')?.fill, '#00f');
}

function assertFindClassDefReturnsUndefinedForAnUnknownName(): void {
    // Step: ask for a name that has no classDef. Check the result is undefined.
    assert.equal(findClassDef(getSource(), 'green'), undefined);
}

function assertFindClassOfNodeReturnsTheLastClassLineThatListsTheNode(): void {
    // Step: node B is in two class lines. Check the later one wins.
    assert.equal(findClassOfNode(getSource(), 'B'), 'blue');
}

function assertFindClassOfNodeReturnsNullForANodeWithNoClass(): void {
    // Step: ask for a node that no class line lists. Check the result is null.
    assert.equal(findClassOfNode(getSource(), 'Z'), null);
}

function assertFindClassStyleOfNodeReturnsTheNameFillAndStrokeOfTheClass(): void {
    // Step: node A has class red. Check name, fill and stroke.
    assert.deepEqual(findClassStyleOfNode(getSource(), 'A'), { name: 'red', fill: '#f00', stroke: '#000' });
}

function assertFindClassStyleOfNodeReturnsNullWhenTheClassDefIsCommentedOut(): void {
    // Step: comment out the classDef of red. Check node A has no style.
    const source = getSource().replace('  classDef red', '  %% classDef red');
    assert.equal(findClassStyleOfNode(source, 'A'), null);
}

test("test_findClassDef_returns_the_named_classDef", assertFindClassDefReturnsTheNamedClassDef);

test("test_findClassDef_returns_undefined_for_an_unknown_name", assertFindClassDefReturnsUndefinedForAnUnknownName);

test("test_findClassOfNode_returns_the_last_class_line_that_lists_the_node", assertFindClassOfNodeReturnsTheLastClassLineThatListsTheNode);

test("test_findClassOfNode_returns_null_for_a_node_with_no_class", assertFindClassOfNodeReturnsNullForANodeWithNoClass);

test("test_findClassStyleOfNode_returns_the_name_fill_and_stroke_of_the_class", assertFindClassStyleOfNodeReturnsTheNameFillAndStrokeOfTheClass);

test("test_findClassStyleOfNode_returns_null_when_the_classDef_is_commented_out", assertFindClassStyleOfNodeReturnsNullWhenTheClassDefIsCommentedOut);
