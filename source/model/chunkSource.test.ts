import { expect, mock, test } from "bun:test";

class FakeCodeBox {
    private static instance: FakeCodeBox | undefined;
    public value = "";

    private constructor() {}

    public static getInstance(): FakeCodeBox {
        FakeCodeBox.instance ??= new FakeCodeBox();
        return FakeCodeBox.instance;
    }
}

async function loadBuildChunkSource() {
    function createFakeDomModule() {
        return { codeBox: FakeCodeBox.getInstance() };
    }
    mock.module("../app/dom.ts", createFakeDomModule);
    const chunkSourceModule = await import("./chunkSource.ts");
    return chunkSourceModule.buildChunkSource;
}

async function assertHeaderLinesAndShownNodesStay() {
    // Scenario: the flowchart line, the classDef line and a shown node line stay. A hidden node line goes.
    const buildChunkSource = await loadBuildChunkSource();
    FakeCodeBox.getInstance().value = "flowchart TD\n    classDef c fill:#fff\n    a[\"A\"]\n    b[\"B\"]";
    expect(buildChunkSource(new Set(["a"]), [], [])).toBe("flowchart TD\nclassDef c fill:#fff\na[\"A\"]");
}

async function assertArrowToHiddenNodeIsDashedWithStub() {
    // Scenario: a shown node pointing at a hidden node gives a dashed arrow, a stub and its class.
    const buildChunkSource = await loadBuildChunkSource();
    FakeCodeBox.getInstance().value = "a --> b";
    const expected = ["a -.-> b", "b[\" \"]", "classDef stub fill:transparent,stroke:transparent,color:transparent", "class b stub"].join("\n");
    expect(buildChunkSource(new Set(["a"]), [], [["a", "b"]])).toBe(expected);
}

async function assertArrowToSiblingIsDashed() {
    // Scenario: a sibling end gives a dashed arrow, and the sibling gets the unchosen class.
    const buildChunkSource = await loadBuildChunkSource();
    FakeCodeBox.getInstance().value = "a --> b";
    const expected = ["a -.-> b", "classDef unchosen fill:#eee,stroke:#bbb,color:#999", "class b unchosen"].join("\n");
    expect(buildChunkSource(new Set(["a", "b"]), ["b"], [["a", "b"]])).toBe(expected);
}

test("test_chunkSource_keeps_header_lines_and_shown_nodes", assertHeaderLinesAndShownNodesStay);
test("test_chunkSource_draws_an_arrow_to_a_hidden_node_dashed_with_a_stub", assertArrowToHiddenNodeIsDashedWithStub);
test("test_chunkSource_draws_an_arrow_dashed_when_an_end_is_a_sibling", assertArrowToSiblingIsDashed);
