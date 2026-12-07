import { getClassDefLinePattern, getClassLinePattern, isCommented } from './classLines.ts';

function isClassNameList(names: string[]) {
    if (names.length < 2)
        return false;
    for (const name of names) {
        const isEmptyName = !name;
        if (isEmptyName)
            return false;
    }
    return true;
}

// The editor reads "red,blue" as one class name, so each name gets its own classDef line.
export function buildSourceWithOneClassPerClassDef(source: string) {
    const result: string[] = [];
    for (const line of source.split('\n')) {
        const match = line.match(getClassDefLinePattern());
        const names = match?.[2].split(',') ?? [];
        // An empty name ("a, b") is not a list: the line stays and the drawer shows its error.
        const isNameList = isClassNameList(names);
        if (!isNameList) {
            result.push(line);
            continue;
        }
        for (const name of names)
            result.push(`${match![1]}classDef ${name} ${match![3]}`);
    }
    return result.join('\n');
}

function getLastClassDefLineIndex(lines: string[]) {
    let lastClassDefLineIndex = -1;
    for (let i = 0; i < lines.length; i++) {
        const isLineCommented = isCommented(lines[i]);
        if (isLineCommented)
            continue;
        const isClassDefLine = getClassDefLinePattern().test(lines[i]);
        if (isClassDefLine)
            lastClassDefLineIndex = i;
    }
    return lastClassDefLineIndex;
}

export function buildSourceWithCreatedClass(source: string, name: string, fill: string, stroke: string) {
    const lines = source.split('\n');
    const newLine = `classDef ${name} fill:${fill},stroke:${stroke}`;
    const lastClassDefLineIndex = getLastClassDefLineIndex(lines);
    if (lastClassDefLineIndex === -1)
        lines.push(newLine);
    else
        lines.splice(lastClassDefLineIndex + 1, 0, newLine);
    return lines.join('\n');
}

function getLineWithRenamedClass(line: string, oldName: string, newName: string) {
    const isLineCommented = isCommented(line);
    if (isLineCommented)
        return line;
    const classDefMatch = line.match(getClassDefLinePattern());
    const isRenamedDef = classDefMatch?.[2] === oldName;
    if (isRenamedDef)
        return `${classDefMatch![1]}classDef ${newName} ${classDefMatch![3]}`;
    const classMatch = line.match(getClassLinePattern());
    const isRenamedAssignment = classMatch?.[3] === oldName;
    if (isRenamedAssignment)
        return `${classMatch![1]}class ${classMatch![2]} ${newName}`;
    return line;
}

export function buildSourceWithRenamedClass(source: string, oldName: string, newName: string) {
    const result: string[] = [];
    for (const line of source.split('\n'))
        result.push(getLineWithRenamedClass(line, oldName, newName));
    return result.join('\n');
}

export function buildSourceWithDeletedClass(source: string, name: string) {
    const result: string[] = [];
    for (const line of source.split('\n')) {
        const isLineCommented = isCommented(line);
        const match = line.match(getClassDefLinePattern());
        const isOtherClass = match?.[2] !== name;
        const isUnrelated = isLineCommented || isOtherClass;
        if (isUnrelated)
            result.push(line);
        else
            result.push(`%% ${line.trim()}`);
    }
    return result.join('\n');
}
