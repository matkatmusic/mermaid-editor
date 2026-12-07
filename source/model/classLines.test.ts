import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStyleText, isCommented, moveClassLinesToEnd, parseClassDefs, parseStyleProps } from "./class-lines.ts";

function assertClassLinesMoveToTheEnd(): void {
    const source = 'flowchart TD\n  class A pink\n  A[One]\n  B[Two]';
    assert.equal(moveClassLinesToEnd(source), 'flowchart TD\n  A[One]\n  B[Two]\n  class A pink');
}

function assertCommentedLineIsDetected(): void {
    assert.equal(isCommented('  %% classDef pink fill:#fff'), true);
    assert.equal(isCommented('  classDef pink fill:#fff'), false);
}

function assertStylePropsKeepTheCommaTailOfAValue(): void {
    const { order, props } = parseStyleProps('fill:#fff,stroke-dasharray:5,5,stroke:#000');
    assert.deepEqual(order, ['fill', 'stroke-dasharray', '5', 'stroke']);
    assert.deepEqual(props, { fill: '#fff', 'stroke-dasharray': '5', stroke: '#000' });
}

function assertStylePropsKeepAnEarlierValueOfARepeatedKey(): void {
    const { order, props } = parseStyleProps('fill:#111,fill:#222');
    assert.deepEqual(order, ['fill:#111', 'fill']);
    assert.equal(props.fill, '#222');
}

function assertStyleTextRoundTrips(): void {
    const styleText = 'fill:#111,fill:#222,stroke-dasharray:5,5';
    const { order, props } = parseStyleProps(styleText);
    assert.equal(buildStyleText(order, props), 'fill:#111,fill:#222,stroke-dasharray:5,5');
}

function assertParseClassDefsReadsNameFillStrokeAndLineIndex(): void {
    const defs = parseClassDefs('flowchart TD\n  classDef pink fill:#f8c8c8,stroke:#c62828');
    assert.deepEqual(defs, [{ name: 'pink', fill: '#f8c8c8', stroke: '#c62828', lineIndex: 1 }]);
}

function assertParseClassDefsReadsLevelColorsAndLevelsOff(): void {
    const defs = parseClassDefs('  classDef pink fill:#f8c8c8,level1:#eee,level5:#111,levels:off');
    assert.equal(defs[0].level1, '#eee');
    assert.equal(defs[0].level5, '#111');
    assert.equal(defs[0].isLevelsOff, true);
}

function assertParseClassDefsSkipsCommentedLines(): void {
    assert.deepEqual(parseClassDefs('  %% classDef pink fill:#f8c8c8'), []);
}

test('moveClassLinesToEnd puts class lines after the other lines', assertClassLinesMoveToTheEnd);
test('isCommented detects a %% line', assertCommentedLineIsDetected);
test('parseStyleProps keeps the comma tail of a value', assertStylePropsKeepTheCommaTailOfAValue);
test('parseStyleProps keeps an earlier value of a repeated key', assertStylePropsKeepAnEarlierValueOfARepeatedKey);
test('buildStyleText rebuilds what parseStyleProps read', assertStyleTextRoundTrips);
test('parseClassDefs reads name, fill, stroke and line index', assertParseClassDefsReadsNameFillStrokeAndLineIndex);
test('parseClassDefs reads level colors and the levels toggle', assertParseClassDefsReadsLevelColorsAndLevelsOff);
test('parseClassDefs skips commented lines', assertParseClassDefsSkipsCommentedLines);
