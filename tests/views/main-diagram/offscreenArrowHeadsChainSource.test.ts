import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChainSource } from "./offscreenArrowHeadsChainSource.ts";

function assertChainSourceLinksTheBlocksInARowAndTheLastBlockBackToTheFirst() {
    const lines = buildChainSource(3).split("\n");
    assert.equal(lines[0], "flowchart TD");
    assert.ok(lines.includes("  B_N0 --> B_N1 --> B_N2"));
    assert.ok(lines.includes("  B_N2 --> B_N0"));
}

function assertChainSourceGivesEveryBlockASizeLine() {
    const lines = buildChainSource(3).split("\n");
    for (const id of ["B_N0", "B_N1", "B_N2"]) {
        assert.ok(lines.includes(`%% ==props==: {"blockId":"${id}","width":160,"height":72}`), id);
    }
}

function main(): void {
    test("test_buildChainSource_links_the_blocks_in_a_row_and_the_last_block_back_to_the_first", assertChainSourceLinksTheBlocksInARowAndTheLastBlockBackToTheFirst);
    test("test_buildChainSource_gives_every_block_a_size_line", assertChainSourceGivesEveryBlockASizeLine);
}

if (import.meta.main) {
    main();
}
