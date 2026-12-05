import { test } from "bun:test";
import assert from "node:assert/strict";
import { readMainDrawnText } from "./main-drawn-text.ts";

function createFakeNodeElement(labelText: string, badgeText: string | null): Element {
    const labelElement = { innerText: labelText };
    const badgeElement = badgeText === null ? null : { innerText: badgeText };
    const nodeElement = {
        querySelector: (selector: string) => {
            if (selector === ".nodeLabel")
                return labelElement;
            return badgeElement;
        },
    };
    return nodeElement as unknown as Element;
}

function assertWholeLabelReturnedWithoutBadge() {
    // Step: a block has label text and no level badge.
    const nodeElement = createFakeNodeElement("Alice\nBob", null);
    // Step: the whole label text comes back.
    assert.equal(readMainDrawnText(nodeElement), "Alice\nBob");
}

function assertBadgeTextAndNewlineRemoved() {
    // Step: a block has a level badge text at the start of its label.
    const nodeElement = createFakeNodeElement("L2\nAlice", "L2");
    // Step: only the text after the badge and its newline comes back.
    assert.equal(readMainDrawnText(nodeElement), "Alice");
}

test("test_readMainDrawnText_returns_the_whole_label_when_the_block_has_no_level_badge", assertWholeLabelReturnedWithoutBadge);

test("test_readMainDrawnText_removes_the_level_badge_text_and_the_newline_after_it", assertBadgeTextAndNewlineRemoved);
