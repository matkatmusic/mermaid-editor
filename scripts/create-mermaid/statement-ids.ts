import ts from "typescript";

function getComparisonOperatorWords(): Record<string, string> {
    return {
        ">": "greater_than",
        "<": "less_than",
        "===": "equals",
        "!==": "not_equals",
        "!=": "not_equals",
        "==": "equals",
        ">=": "greater_than_or_equal",
        "<=": "less_than_or_equal",
    };
}

function getOtherOperatorWords(): Record<string, string> {
    return {
        "!": "not",
        "&&": "and",
        "||": "or",
        "=": "equals",
        "+=": "plus_equals",
        "-=": "minus_equals",
        "*=": "times_equals",
        "/=": "divide_equals",
        "%": "modulo",
        "??": "nullish",
    };
}

function getOperatorWords(): Record<string, string> {
    const comparisonOperatorWords = getComparisonOperatorWords();
    const otherOperatorWords = getOtherOperatorWords();
    return { ...comparisonOperatorWords, ...otherOperatorWords };
}

function getDroppedKeywords(): Set<string> {
    return new Set(["const", "let", "var", "await", "new"]);
}

// ponytail: contextual-keyword range markers are runtime-only, not in the public d.ts; look up by name so a renumber can't break us.
// const KIND = ts.SyntaxKind as unknown as Record<string, number>;
// const FIRST_CONTEXTUAL_KEYWORD = KIND.FirstContextualKeyword;
// const LAST_CONTEXTUAL_KEYWORD = KIND.LastContextualKeyword;
function getContextualKeywordRange(): { first: number; last: number } {
    const syntaxKinds: Record<string, string | number> = ts.SyntaxKind;
    const first = Number(syntaxKinds.FirstContextualKeyword);
    const last = Number(syntaxKinds.LastContextualKeyword);
    return { first, last };
}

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

function isContextualKeyword(tokenKind: ts.SyntaxKind): boolean {
    const range = getContextualKeywordRange();
    const isAtLeastFirstContextualKeyword = tokenKind >= range.first;
    const isAtMostLastContextualKeyword = tokenKind <= range.last;
    return isAtLeastFirstContextualKeyword && isAtMostLastContextualKeyword;
}

function getOperatorOrContextualKeywordWord(tokenKind: ts.SyntaxKind, tokenText: string): string | undefined {
    const operatorWords = getOperatorWords();
    const operatorWord = operatorWords[tokenText];
    const hasOperatorWord = operatorWord !== undefined;
    if (hasOperatorWord) {
        return operatorWord;
    }
    const isTokenContextualKeyword = isContextualKeyword(tokenKind);
    if (isTokenContextualKeyword) {
        return tokenText;
    }
    return undefined;
}

function isOfOrInKeyword(tokenKind: ts.SyntaxKind): boolean {
    const isOfKeyword = tokenKind === ts.SyntaxKind.OfKeyword;
    const isInKeyword = tokenKind === ts.SyntaxKind.InKeyword;
    return isOfKeyword || isInKeyword;
}

function getKeywordOrOperatorWord(tokenKind: ts.SyntaxKind, tokenText: string): string | undefined {
    if (tokenKind === ts.SyntaxKind.ReturnKeyword) {
        return "return";
    }
    const isTokenOfOrInKeyword = isOfOrInKeyword(tokenKind);
    if (isTokenOfOrInKeyword) {
        return tokenText;
    }
    const droppedKeywords = getDroppedKeywords();
    const isDroppedKeyword = droppedKeywords.has(tokenText);
    if (isDroppedKeyword) {
        return undefined;
    }
    return getOperatorOrContextualKeywordWord(tokenKind, tokenText);
}

function getWordForToken(scanner: ts.Scanner, tokenKind: ts.SyntaxKind): string | undefined {
    if (tokenKind === ts.SyntaxKind.StringLiteral) {
        return scanner.getTokenValue();
    }
    const tokenText = scanner.getTokenText();
    const isIdentifier = tokenKind === ts.SyntaxKind.Identifier;
    const isNumericLiteral = tokenKind === ts.SyntaxKind.NumericLiteral;
    const isIdentifierOrNumericLiteral = isIdentifier || isNumericLiteral;
    if (isIdentifierOrNumericLiteral) {
        return tokenText;
    }
    return getKeywordOrOperatorWord(tokenKind, tokenText);
}

export function computeBaseId(statementText: string): string {
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, statementText);
    const words: string[] = [];
    let tokenKind = scanner.scan();
    while (tokenKind !== ts.SyntaxKind.EndOfFileToken) {
        const word = getWordForToken(scanner, tokenKind);
        const hasWord = word !== undefined;
        if (hasWord) {
            words.push(word);
        }
        tokenKind = scanner.scan();
    }
    const joinedWords = words.join("_");
    return joinedWords.replace(/[^A-Za-z0-9_]/g, "_");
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

export function convertLabelToEscapedText(text: string): string {
    const backslashEscaped = text.replace(/\\/g, "#92;");
    const quoteEscaped = backslashEscaped.replace(/"/g, "#quot;");
    return quoteEscaped.replace(/\s+/g, " ");
}
