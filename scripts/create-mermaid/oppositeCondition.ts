function getConditionOpposites(): [string, string][] {
    return [
        ["!==", "==="],
        ["===", "!=="],
        [">=", "<"],
        ["<=", ">"],
        [">", "<="],
        ["<", ">="],
    ];
}

export function computeOppositeCondition(conditionText: string): string {
    const startsWithNot = conditionText.startsWith("!");
    if (startsWithNot) {
        return conditionText.slice(1);
    }
    const conditionOpposites = getConditionOpposites();
    for (const [operator, opposite] of conditionOpposites) {
        const includesOperator = conditionText.includes(operator);
        if (includesOperator) {
            return conditionText.replace(operator, opposite);
        }
    }
    return `!(${conditionText})`;
}
