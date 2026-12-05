import { CLASSDEF_LINE_RE, LEVELS_OFF_VALUE, LEVELS_TOGGLE_KEY, LevelColorKey, buildStyleText, isCommented, parseStyleProps } from './class-lines.ts';

function filterOrderWithoutKeys(order: string[], excludedKeys: string[]): string[] {
    const keptKeys: string[] = [];
    for (const key of order) {
        const isExcluded = excludedKeys.includes(key.split(':')[0]);
        if (!isExcluded)
            keptKeys.push(key);
    }
    return keptKeys;
}

function buildClassDefLineWithColors(match: RegExpMatchArray, name: string, fill: string, stroke: string): string {
    const { order, props } = parseStyleProps(match[3]);
    const hasFill = order.includes('fill');
    if (!hasFill)
        order.push('fill');
    const hasStroke = order.includes('stroke');
    if (!hasStroke)
        order.push('stroke');
    props.fill = fill;
    props.stroke = stroke;
    return `${match[1]}classDef ${name} ${buildStyleText(order, props)}`;
}

function buildClassColorsLine(line: string, name: string, fill: string, stroke: string): string {
    const isLineCommented = isCommented(line);
    if (isLineCommented)
        return line;
    const match = line.match(CLASSDEF_LINE_RE);
    if (match?.[2] !== name)
        return line;
    return buildClassDefLineWithColors(match, name, fill, stroke);
}

export function buildSourceWithClassColors(source: string, name: string, fill: string, stroke: string) {
    const result: string[] = [];
    for (const line of source.split('\n')) {
        const rewrittenLine = buildClassColorsLine(line, name, fill, stroke);
        result.push(rewrittenLine);
    }
    return result.join('\n');
}

function buildClassLevelColorLine(line: string, name: string, key: LevelColorKey, color: string): string {
    const match = line.match(CLASSDEF_LINE_RE);
    if (match?.[2] !== name)
        return line;
    const { order, props } = parseStyleProps(match[3]);
    const hasKey = order.includes(key);
    if (!hasKey)
        order.push(key);
    props[key] = color;
    return `${match[1]}classDef ${name} ${buildStyleText(order, props)}`;
}

export function buildSourceWithClassLevelColor(source: string, name: string, key: LevelColorKey, color: string) {
    const result: string[] = [];
    for (const line of source.split('\n')) {
        const rewrittenLine = buildClassLevelColorLine(line, name, key, color);
        result.push(rewrittenLine);
    }
    return result.join('\n');
}

function buildClassLevelsToggleLine(line: string, name: string, isOn: boolean): string {
    const match = line.match(CLASSDEF_LINE_RE);
    if (match?.[2] !== name)
        return line;
    const { order, props } = parseStyleProps(match[3]);
    const keys = filterOrderWithoutKeys(order, [LEVELS_TOGGLE_KEY]);
    if (!isOn) {
        keys.push(LEVELS_TOGGLE_KEY);
        props[LEVELS_TOGGLE_KEY] = LEVELS_OFF_VALUE;
    }
    return `${match[1]}classDef ${name} ${buildStyleText(keys, props)}`;
}

export function buildSourceWithClassLevelsToggle(source: string, name: string, isOn: boolean) {
    const result: string[] = [];
    for (const line of source.split('\n')) {
        const rewrittenLine = buildClassLevelsToggleLine(line, name, isOn);
        result.push(rewrittenLine);
    }
    return result.join('\n');
}

function buildLineWithoutLevelKeys(line: string, levelKeys: string[]): string {
    const match = line.match(CLASSDEF_LINE_RE);
    if (!match)
        return line;
    const { order, props } = parseStyleProps(match[3]);
    const keptKeys = filterOrderWithoutKeys(order, levelKeys);
    if (keptKeys.length === order.length)
        return line;
    return `${match[1]}classDef ${match[2]} ${buildStyleText(keptKeys, props)}`;
}

// Only the render path uses this text: Mermaid would put the unknown keys into the style of the drawn block.
export function buildSourceWithoutClassLevelKeys(source: string) {
    const levelKeys: string[] = [...Object.values(LevelColorKey), LEVELS_TOGGLE_KEY];
    const result: string[] = [];
    for (const line of source.split('\n')) {
        const rewrittenLine = buildLineWithoutLevelKeys(line, levelKeys);
        result.push(rewrittenLine);
    }
    return result.join('\n');
}
