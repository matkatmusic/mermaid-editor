// Node color comes only from classDef/class lines now; parses them, replacing retired state.typeColors/nodeTypes.

export interface ClassDef {
    name: string;
    fill: string;
    stroke: string;
    lineIndex: number;
    // The fill of a level 1 and of a level 5 block, when the user picked it.
    level1?: string;
    level5?: string;
    // Only a class with its levels turned off has this value.
    isLevelsOff?: boolean;
}

// The third key that Mermaid does not know. A classDef line with no such key has its levels on.
// export const LEVELS_TOGGLE_KEY = 'levels';
// export const LEVELS_OFF_VALUE = 'off';
export function getLevelsToggleKey() {
    return 'levels';
}
export function getLevelsOffValue() {
    return 'off';
}

// The two keys of a classDef line that Mermaid does not know. An object, not an enum (erasableSyntaxOnly).
// export const LevelColorKey = { Lowest: 'level1', Highest: 'level5' } as const;
// export type LevelColorKey = (typeof LevelColorKey)[keyof typeof LevelColorKey];
export function getLevelColorKeys() {
    return { Lowest: 'level1', Highest: 'level5' } as const;
}
export type LevelColorKey = ReturnType<typeof getLevelColorKeys>[keyof ReturnType<typeof getLevelColorKeys>];

// export const CLASSDEF_LINE_RE = /^(\s*)classDef\s+(\S+)\s+(.+?)\s*$/;
// export const CLASS_LINE_RE = /^(\s*)class\s+(\S+)\s+(\S+)\s*$/;
export function getClassDefLinePattern() {
    return /^(\s*)classDef\s+(\S+)\s+(.+?)\s*$/;
}
export function getClassLinePattern() {
    return /^(\s*)class\s+(\S+)\s+(\S+)\s*$/;
}

// The classes every new document starts with.
// export const DEFAULT_CLASS_LINES = [
//     '  classDef information fill:#ffffff,stroke:#000000',
//     '  classDef Decision fill:#ffff00,stroke:#000000',
//     '  classDef Yes-path fill:#00ff00,stroke:#000000',
//     '  classDef No-path fill:#ff0000,stroke:#000000',
//     '  classDef Checkpoint fill:#ff8000,stroke:#000000',
//     '  classDef Action fill:#fc00ff,stroke:#000000',
//     '  classDef Question fill:#79d4fb,stroke:#000000',
//     '  classDef Answer fill:#5df9b5,stroke:#000000',
// ];
export function getDefaultClassLines() {
    return [
        '  classDef information fill:#ffffff,stroke:#000000',
        '  classDef Decision fill:#ffff00,stroke:#000000',
        '  classDef Yes-path fill:#00ff00,stroke:#000000',
        '  classDef No-path fill:#ff0000,stroke:#000000',
        '  classDef Checkpoint fill:#ff8000,stroke:#000000',
        '  classDef Action fill:#fc00ff,stroke:#000000',
        '  classDef Question fill:#79d4fb,stroke:#000000',
        '  classDef Answer fill:#5df9b5,stroke:#000000',
    ];
}

// Mermaid drops a class whose class line comes before its node, so class lines go last.
export function moveClassLinesToEnd(source: string): string {
    const otherLines: string[] = [];
    const classLines: string[] = [];
    for (const line of source.split('\n')) {
        const isClassLine = getClassLinePattern().test(line);
        if (isClassLine)
            classLines.push(line);
        else
            otherLines.push(line);
    }
    return [...otherLines, ...classLines].join('\n');
}

export function isCommented(line: string) {
    return line.trim().startsWith('%%');
}

export function parseStyleProps(styleText: string) {
    const order: string[] = [];
    const props: Record<string, string> = {};
    for (const part of styleText.split(',')) {
        const trimmed = part.trim();
        if (!trimmed)
            continue;
        addStylePart(order, props, trimmed);
    }
    return { order, props };
}

function addStylePart(order: string[], props: Record<string, string>, trimmed: string) {
    const colonIndex = trimmed.indexOf(':');
    // A part with no colon is the tail of a comma value ("5\,5"): keep its whole text.
    if (colonIndex === -1) {
        order.push(trimmed);
        return;
    }
    const key = trimmed.slice(0, colonIndex).trim();
    // An earlier value of a repeated key has no effect, but it stays as its whole text.
    if (key in props)
        order[order.indexOf(key)] = `${key}:${props[key]}`;
    order.push(key);
    props[key] = trimmed.slice(colonIndex + 1).trim();
}

export function buildStyleText(order: string[], props: Record<string, string>) {
    const parts: string[] = [];
    for (const key of order)
    // parts.push(`${key}:${props[key]}`);
        parts.push(key in props ? `${key}:${props[key]}` : key);
    return parts.join(',');
}

export function parseClassDefs(source: string): ClassDef[] {
    const defs: ClassDef[] = [];
    const lines = source.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const isLineCommented = isCommented(lines[i]);
        if (isLineCommented)
            continue;
        const match = lines[i].match(getClassDefLinePattern());
        if (!match)
            continue;
        defs.push(buildClassDef(match, i));
    }
    return defs;
}

function buildClassDef(match: RegExpMatchArray, lineIndex: number): ClassDef {
    const { props } = parseStyleProps(match[3]);
    const def: ClassDef = { name: match[2], fill: props.fill ?? '', stroke: props.stroke ?? '', lineIndex };
    for (const key of Object.values(getLevelColorKeys())) {
        if (props[key])
            def[key] = props[key];
    }
    const levelsToggleKey = getLevelsToggleKey();
    const levelsOffValue = getLevelsOffValue();
    if (props[levelsToggleKey] === levelsOffValue)
        def.isLevelsOff = true;
    return def;
}

