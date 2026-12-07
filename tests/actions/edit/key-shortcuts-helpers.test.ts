import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLongChain } from "./key-shortcuts-helpers.ts";

function verifyBuildLongChainDeclaresEveryBlockAndLinksEachToTheNext(): void {
    const source = buildLongChain(3);
    assert.equal(
        source,
        'flowchart TD\n  B_N0["N0"]\n  B_N1["N1"]\n  B_N2["N2"]\n  B_N0 --> B_N1\n  B_N1 --> B_N2',
    );
}

function verifyBuildLongChainWithOneBlockHasNoEdges(): void {
    assert.equal(buildLongChain(1), 'flowchart TD\n  B_N0["N0"]');
}

test("test_buildLongChain_declares_every_block_and_links_each_to_the_next", verifyBuildLongChainDeclaresEveryBlockAndLinksEachToTheNext);

test("test_buildLongChain_with_one_block_has_no_edges", verifyBuildLongChainWithOneBlockHasNoEdges);
