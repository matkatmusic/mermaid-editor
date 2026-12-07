import { expect, mock, test } from "bun:test";

class FakeCodeBoxMemory {
    private static instance = new FakeCodeBoxMemory();
    public codeBox = { value: "" };
    private constructor() {}
    public static getInstance(): FakeCodeBoxMemory {
        return FakeCodeBoxMemory.instance;
    }
}

function createFakeDomModule() {
    return { codeBox: FakeCodeBoxMemory.getInstance().codeBox };
}

async function buildChunkSourceFromCode(codeText: string, shown: Set<string>, siblings: string[], edges: [string, string][]) {
    FakeCodeBoxMemory.getInstance().codeBox.value = codeText;
    mock.module("../app/dom.ts", createFakeDomModule);
    const { buildChunkSource } = await import("./chunkSource.ts");
    return buildChunkSource(shown, siblings, edges);
}

async function assertClassLineKeepsOnlyShownNonSiblingIds() {
    // Scenario: a class line keeps the shown ids that are not siblings, and is dropped when none stay.
    const chunkSource = await buildChunkSourceFromCode("class a,b,c warm\nclass c warm", new Set(["a", "b"]), ["b"], []);
    expect(chunkSource).toBe("class a warm\nclassDef unchosen fill:#eee,stroke:#bbb,color:#999\nclass b unchosen");
}

async function assertArrowBetweenTwoShownNodesIsSolid() {
    // Scenario: both ends shown and neither a sibling gives a solid arrow.
    const chunkSource = await buildChunkSourceFromCode("a --> b", new Set(["a", "b"]), [], [["a", "b"]]);
    expect(chunkSource).toBe("a --> b");
}

async function assertArrowFromHiddenNodeIsDroppedWhenTargetHasShownPredecessor() {
    // Scenario: h is hidden and b has the shown predecessor a.  The arrow `h --> b` goes. The arrow `a --> b` stays.
    const chunkSource = await buildChunkSourceFromCode("h --> b\na --> b", new Set(["a", "b"]), [], [["h", "b"], ["a", "b"]]);
    expect(chunkSource).toBe("a --> b");
}

async function assertChainSplitsIntoOneArrowPerPair() {
    // Scenario: `a --> b --> c` gives two arrows.
    const chunkSource = await buildChunkSourceFromCode("a --> b --> c", new Set(["a", "b", "c"]), [], [["a", "b"], ["b", "c"]]);
    expect(chunkSource).toBe("a --> b\nb --> c");
}

test("test_chunkSource_keeps_only_shown_non_sibling_ids_in_a_class_line", assertClassLineKeepsOnlyShownNonSiblingIds);
test("test_chunkSource_draws_an_arrow_between_two_shown_nodes_solid", assertArrowBetweenTwoShownNodesIsSolid);
test("test_chunkSource_drops_an_arrow_from_a_hidden_node_when_the_target_has_a_shown_predecessor", assertArrowFromHiddenNodeIsDroppedWhenTargetHasShownPredecessor);
test("test_chunkSource_splits_a_chain_into_one_arrow_per_pair", assertChainSplitsIntoOneArrowPerPair);
