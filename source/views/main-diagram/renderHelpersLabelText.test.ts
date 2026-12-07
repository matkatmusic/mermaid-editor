import { test } from "bun:test";
import assert from "node:assert/strict";
import * as renderHelpers from "./renderHelpersLabelText.ts";

interface FakeRect { width: number; left: number; right: number; top: number; bottom: number }
interface FakeTextNode { rects: FakeRect[] }

function installFakeDocument(fakeLabelTextNodes: FakeTextNode[]): void {
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.NodeFilter = { SHOW_TEXT: 4 };
    globalScope.document = {
        createTreeWalker: () => {
            let index = 0;
            return { nextNode: () => fakeLabelTextNodes[index++] ?? null };
        },
        createRange: () => {
            let selectedNode: FakeTextNode = { rects: [] };
            return {
                selectNodeContents: (node: FakeTextNode) => {
                    selectedNode = node;
                },
                getClientRects: () => selectedNode.rects,
            };
        },
    };
}

function createFakeLabelNode(): { querySelector: () => object } {
    return { querySelector: () => ({}) };
}

function assertPointInsideTextBoundsIsInside(): void {
    installFakeDocument([{ rects: [{ width: 20, left: 10, right: 30, top: 5, bottom: 15 }] }]);
    assert.equal(renderHelpers.isPointInsideLabelText(createFakeLabelNode() as unknown as Element, 20, 10), true);
}

function assertPointOutsideTextBoundsIsOutside(): void {
    installFakeDocument([{ rects: [{ width: 20, left: 10, right: 30, top: 5, bottom: 15 }] }]);
    assert.equal(renderHelpers.isPointInsideLabelText(createFakeLabelNode() as unknown as Element, 40, 10), false);
}

function assertZeroWidthRectanglesAreIgnored(): void {
    installFakeDocument([{ rects: [{ width: 0, left: 0, right: 0, top: 0, bottom: 100 }, { width: 20, left: 10, right: 30, top: 5, bottom: 15 }] }]);
    assert.equal(renderHelpers.isPointInsideLabelText(createFakeLabelNode() as unknown as Element, 5, 50), false);
}

function assertRectanglesOfEveryTextNodeAreJoined(): void {
    installFakeDocument([
        { rects: [{ width: 20, left: 10, right: 30, top: 5, bottom: 15 }] },
        { rects: [{ width: 20, left: 10, right: 30, top: 15, bottom: 25 }] },
    ]);
    assert.equal(renderHelpers.isPointInsideLabelText(createFakeLabelNode() as unknown as Element, 20, 22), true);
}

test("isPointInsideLabelText is true for a point inside the text bounds", assertPointInsideTextBoundsIsInside);
test("isPointInsideLabelText is false for a point outside the text bounds", assertPointOutsideTextBoundsIsOutside);
test("isPointInsideLabelText ignores zero-width rectangles", assertZeroWidthRectanglesAreIgnored);
test("isPointInsideLabelText joins the rectangles of every text node", assertRectanglesOfEveryTextNodeAreJoined);
