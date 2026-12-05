import { test } from "node:test";
import assert from "node:assert/strict";
import { CHOICE_PREFIX, KIND_PREFIXES } from "./node-name-prefixes.ts";

function assert_kindPrefixesHoldThePrefixOfEachNodeKind() {
    assert.equal(KIND_PREFIXES.question, "Q_");
    assert.equal(KIND_PREFIXES.block, "B_");
    assert.equal(KIND_PREFIXES.choice, "Q_CHOICE_");
    assert.equal(CHOICE_PREFIX, "Q_CHOICE_");
}

test("test_kind_prefixes_hold_the_prefix_of_each_node_kind", assert_kindPrefixesHoldThePrefixOfEachNodeKind);
