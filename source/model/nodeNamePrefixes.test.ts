import { test } from "node:test";
import assert from "node:assert/strict";
import { getChoicePrefix, getKindPrefixes } from "./nodeNamePrefixes.ts";

function assert_kindPrefixesHoldThePrefixOfEachNodeKind() {
    assert.equal(getKindPrefixes().question, "Q_");
    assert.equal(getKindPrefixes().block, "B_");
    assert.equal(getKindPrefixes().choice, "Q_CHOICE_");
    assert.equal(getChoicePrefix(), "Q_CHOICE_");
}

test("test_kind_prefixes_hold_the_prefix_of_each_node_kind", assert_kindPrefixesHoldThePrefixOfEachNodeKind);
