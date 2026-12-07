import { test } from "node:test";
import assert from "node:assert/strict";
import { buildArrowHead } from "./offscreenArrowHeadElement.ts";

function createMarkerStandIn() {
    const markerPath = { getAttribute: (name: string) => ({ d: "M0 0 L10 5 L0 10 z", style: "stroke-width: 1" })[name] ?? null };
    return {
        querySelector: () => markerPath,
        viewBox: { baseVal: { width: 10, height: 10 } },
        markerWidth: { baseVal: { value: 20 } },
        markerHeight: { baseVal: { value: 40 } },
        refX: { baseVal: { value: 3 } },
        refY: { baseVal: { value: 4 } },
    } as unknown as SVGMarkerElement;
}

function createPathStandIn() {
    return {
        getPointAtLength: (length: number) => ({ x: length, y: 5 }),
        getTotalLength: () => 100,
        getAttribute: () => "edge-7",
    } as unknown as SVGPathElement;
}

function createHeadStandIn(attributes: Record<string, string>) {
    function setAttribute(name: string, value: string) {
        attributes[name] = value;
    }
    return { setAttribute, style: { fill: "", stroke: "" } };
}

function getComputedStyleStandIn() {
    return { fill: "red", stroke: "blue" };
}

function buildArrowHeadWithStandIns(length: number) {
    const attributes: Record<string, string> = {};
    const head = createHeadStandIn(attributes);
    const originalDocument = globalThis.document;
    const originalGetComputedStyle = globalThis.getComputedStyle;
    globalThis.document = { createElementNS: () => head } as unknown as Document;
    globalThis.getComputedStyle = getComputedStyleStandIn as unknown as typeof getComputedStyle;
    const result = buildArrowHead(createPathStandIn(), length, createMarkerStandIn());
    globalThis.document = originalDocument;
    globalThis.getComputedStyle = originalGetComputedStyle;
    return { attributes, head, result };
}

function test_buildArrowHead_copies_marker_shape_and_style() {
    // Scenario: the head gets the marker path shape, its look class, and the computed fill and stroke.
    const { attributes, head, result } = buildArrowHeadWithStandIns(10);
    assert.equal(result, head);
    assert.equal(attributes["d"], "M0 0 L10 5 L0 10 z");
    assert.equal(attributes["class"], "arrowMarkerPath offscreen-arrow-head");
    assert.equal(head.style.fill, "red");
    assert.equal(head.style.stroke, "blue");
    assert.equal(attributes["data-edge-id"], "edge-7");
}

function test_buildArrowHead_places_tip_on_point_with_marker_scale_and_line_direction() {
    // Scenario: a flat line going right gives angle 0.
    // The scale is the smaller viewBox ratio. The ref point is shifted back.
    const { attributes } = buildArrowHeadWithStandIns(10);
    assert.equal(attributes["transform"], "translate(10 5) rotate(0) scale(2) translate(-3 -4)");
}

test("test_buildArrowHead_copies_marker_shape_and_style", test_buildArrowHead_copies_marker_shape_and_style);
test("test_buildArrowHead_places_tip_on_point_with_marker_scale_and_line_direction", test_buildArrowHead_places_tip_on_point_with_marker_scale_and_line_direction);
