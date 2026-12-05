import { test } from "node:test";
import assert from "node:assert/strict";
import { buildClassStyleIndex, findNodeStyle } from "./class-style-index.ts";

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

function assertFindNodeStyleReturnsTheClassOfTheNode(): void {
    // Step: build the index. Ask for node A. Check the name, fill, and stroke.
    const index = buildClassStyleIndex(getSource());
    assert.deepEqual(findNodeStyle(index, 'A'), { name: 'red', fill: '#f00', stroke: '#000' });
}

function assertLastClassLineWinsForANode(): void {
    // Step: node B has two class lines. The later line (blue) wins.
    const index = buildClassStyleIndex(getSource());
    assert.equal(findNodeStyle(index, 'B')?.name, 'blue');
}

function assertCommentedClassLineIsIgnored(): void {
    // Step: comment out the class line. Node A has no style.
    const source = ['classDef red fill:#f00,stroke:#000', '%% class A red'].join('\n');
    assert.equal(findNodeStyle(buildClassStyleIndex(source), 'A'), null);
}

function assertNodeWithoutClassHasNoStyle(): void {
    // Step: ask for a node with no class line. Get null.
    const index = buildClassStyleIndex(getSource());
    assert.equal(findNodeStyle(index, 'Z'), null);
}

function assertClassWithoutDefinitionHasNoStyle(): void {
    // Step: class line names a class with no classDef. Get null.
    const index = buildClassStyleIndex('class A ghost');
    assert.equal(findNodeStyle(index, 'A'), null);
}

test('findNodeStyle returns the class of the node', assertFindNodeStyleReturnsTheClassOfTheNode);
test('last class line wins for a node', assertLastClassLineWinsForANode);
test('commented class line is ignored', assertCommentedClassLineIsIgnored);
test('node without class has no style', assertNodeWithoutClassHasNoStyle);
test('class without definition has no style', assertClassWithoutDefinitionHasNoStyle);
