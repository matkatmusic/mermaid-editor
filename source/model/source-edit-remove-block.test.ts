import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { buildBlockRemovedSource, buildChoiceRemovedSource } from './source-edit-remove-block.ts';

function assertBlockRemovalJoinsParentToChild(): void {
    // Step: remove the middle block of a chain. Check its parent now points to its child.
    const source = ['flowchart TD', '  B_A["A"]', '  B_M["M"]', '  B_C["C"]', '  B_A --> B_M', '  B_M --> B_C'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildBlockRemovedSource(graph, 'B_M');
    assert.equal(result, ['flowchart TD', '  B_A["A"]', '  B_C["C"]', '  B_A --> B_C'].join('\n'));
}

function assertBlockRemovalKeepsTheArrowInText(): void {
    // Step: remove a block whose arrow in has text and whose arrow out has none. Check the new arrow has the text.
    const source = ['flowchart TD', '  B_A["A"]', '  B_M["M"]', '  B_C["C"]', '  B_A -- "yes" --> B_M', '  B_M --> B_C'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildBlockRemovedSource(graph, 'B_M');
    assert.ok(result.includes('  B_A -- "yes" --> B_C'));
}

function assertBlockRemovalKeepsTheArrowOutTextWhenTheArrowInHasNone(): void {
    // Step: remove a block whose arrow in has no text and whose arrow out has text. Check the new arrow has the text.
    const source = ['flowchart TD', '  B_A["A"]', '  B_M["M"]', '  B_C["C"]', '  B_A --> B_M', '  B_M -- "no" --> B_C'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildBlockRemovedSource(graph, 'B_M');
    assert.ok(result.includes('  B_A -- "no" --> B_C'));
}

function assertBlockRemovalIgnoresAnArrowToItself(): void {
    // Step: remove a block that has an arrow to itself. Check no arrow is left and no id of the block stays.
    const source = ['flowchart TD', '  B_A["A"]', '  B_M["M"]', '  B_A --> B_M', '  B_M --> B_M'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildBlockRemovedSource(graph, 'B_M');
    assert.equal(result, ['flowchart TD', '  B_A["A"]'].join('\n'));
}

function assertBlockRemovalKeepsOtherArrowsOnTheSameLine(): void {
    // Step: remove a block that shares an arrow line with other arrows. Check the other arrows stay.
    const source = ['flowchart TD', '  B_A["A"]', '  B_M["M"]', '  B_C["C"]', '  B_A --> B_M --> B_C'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildBlockRemovedSource(graph, 'B_M');
    assert.ok(result.includes('  B_A --> B_C'));
    assert.ok(!result.includes('B_M'));
}

function assertChoiceRemovalDropsTheChoiceAndItsArrows(): void {
    // Step: remove one choice of a decision. Check the choice and its arrows are gone and the other choice stays.
    const source = ['flowchart TD', '  Q_X{"Q"}', '  C_1["one"]', '  C_2["two"]', '  Q_X --> C_1', '  Q_X --> C_2'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildChoiceRemovedSource(graph, 'C_1');
    assert.ok(!result.includes('C_1'));
    assert.ok(result.includes('  Q_X --> C_2'));
}

function assertChoiceRemovalDoesNotJoinParentToChild(): void {
    // Step: remove a choice that has a block after it. Check no arrow joins the decision to the block.
    const source = ['flowchart TD', '  Q_X{"Q"}', '  C_1["one"]', '  B_N["next"]', '  Q_X --> C_1', '  C_1 --> B_N'].join('\n');
    const { graph } = parseEditorGraph(source);
    const result = buildChoiceRemovedSource(graph, 'C_1');
    assert.ok(!result.includes('Q_X --> B_N'));
    assert.ok(result.includes('B_N["next"]'));
}

test('test_block_removal_joins_parent_to_child', assertBlockRemovalJoinsParentToChild);

test('test_block_removal_keeps_the_arrow_in_text', assertBlockRemovalKeepsTheArrowInText);

test('test_block_removal_keeps_the_arrow_out_text_when_the_arrow_in_has_none', assertBlockRemovalKeepsTheArrowOutTextWhenTheArrowInHasNone);

test('test_block_removal_ignores_an_arrow_to_itself', assertBlockRemovalIgnoresAnArrowToItself);

test('test_block_removal_keeps_other_arrows_on_the_same_line', assertBlockRemovalKeepsOtherArrowsOnTheSameLine);

test('test_choice_removal_drops_the_choice_and_its_arrows', assertChoiceRemovalDropsTheChoiceAndItsArrows);

test('test_choice_removal_does_not_join_parent_to_child', assertChoiceRemovalDoesNotJoinParentToChild);
