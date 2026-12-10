import { test, mock } from "bun:test";
import assert from "node:assert/strict";

function createFakeDiagramBoxModule(fakeSvg: object) {
    function findFakeSvg() {
        return fakeSvg;
    }
    return () => ({ diagramBox: { querySelector: findFakeSvg } });
}

async function test_getDiagramSvg_returns_the_svg_of_the_diagram_box() {
    const fakeSvg = {};
    mock.module("../../app/dom.ts", createFakeDiagramBoxModule(fakeSvg));
    const { getDiagramSvg } = await import("./minimapElements.ts");
    assert.equal(getDiagramSvg(), fakeSvg);
}

test("test_getDiagramSvg_returns_the_svg_of_the_diagram_box", test_getDiagramSvg_returns_the_svg_of_the_diagram_box);
