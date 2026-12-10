import assert from "node:assert/strict";

export function assertNewDecisionHasOneLeadingChoiceInto(source: string, targetId: string) {
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_NEW["New choice"]'));
    assert.ok(source.includes('Q_NEW_1 --> Q_CHOICE_NEW_1_NEW'));
    const decisionOutgoingCount = source.split('Q_NEW_1 -->').length - 1;
    assert.equal(decisionOutgoingCount, 1);
    assert.ok(source.includes(`Q_CHOICE_NEW_1_NEW --> ${targetId}`));
}
