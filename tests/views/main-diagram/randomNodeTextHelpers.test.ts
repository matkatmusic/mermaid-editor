import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDiagram, generateRandomTexts, getRandomTextSettings } from "./randomNodeTextHelpers.ts";

function verifyGenerateRandomTextsGivesTheSameTextsForTheSameSeed() {
    const texts = generateRandomTexts(180);
    assert.equal(texts.length, getRandomTextSettings().textCount);
    assert.deepEqual(generateRandomTexts(180), texts);
}

function verifyBuildDiagramJoinsTheBlocksInOneChain() {
    const diagram = buildDiagram([{ index: 0, typed: "a" }, { index: 1, typed: "b" }]);
    assert.equal(diagram, 'flowchart TD\n  %% ==props==: {"blockId":"B_0","level":2}\n  B_0["a"]\n  B_1["b"]\n  B_0 --> B_1');
}

test("test_generate_random_texts_gives_the_same_texts_for_the_same_seed", verifyGenerateRandomTextsGivesTheSameTextsForTheSameSeed);

test("test_build_diagram_joins_the_blocks_in_one_chain", verifyBuildDiagramJoinsTheBlocksInOneChain);
