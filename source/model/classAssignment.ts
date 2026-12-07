import { getClassLinePattern, isCommented } from './classLines.ts';
import { buildLineWithoutClassMarks } from './classMarks.ts';

function listIdsExcept(ids: string[], nodeId: string) {
    const otherIds: string[] = [];
    for (const id of ids) {
        const isOtherNode = id !== nodeId;
        if (isOtherNode)
            otherIds.push(id);
    }
    return otherIds;
}

function buildLineWithoutNodeId(line: string, nodeId: string) {
    const isLineCommented = isCommented(line);
    if (isLineCommented)
        return line;
    const match = line.match(getClassLinePattern());
    if (!match)
        return line;
    const ids = match[2].split(',');
    const withoutId = listIdsExcept(ids, nodeId);
    if (withoutId.length === ids.length)
        return line;
    if (withoutId.length === 0)
        return `%% ${line.trim()}`;
    return `${match[1]}class ${withoutId.join(',')} ${match[3]}`;
}

function buildLinesWithoutNodeClass(lines: string[], nodeId: string) {
    const result: string[] = [];
    for (const line of lines)
        result.push(buildLineWithoutNodeId(line, nodeId));
    return result;
}

// A mark that stays would give the block a second color name.
function buildLinesWithoutNodeMarks(lines: string[], nodeId: string) {
    function isRemovedMarkOfNode(id: string) {
        return id === nodeId;
    }
    const result: string[] = [];
    for (const line of lines)
        result.push(buildLineWithoutClassMarks(line, isRemovedMarkOfNode));
    return result;
}

function matchActiveClassLine(line: string) {
    const isLineCommented = isCommented(line);
    if (isLineCommented)
        return null;
    return line.match(getClassLinePattern());
}

function updateClassLinesOfName(lines: string[], nodeId: string, className: string) {
    let isAssigned = false;
    for (let i = 0; i < lines.length; i++) {
        const match = matchActiveClassLine(lines[i]);
        if (!match)
            continue;
        if (match[3] !== className)
            continue;
        lines[i] = `${match[1]}class ${match[2]},${nodeId} ${className}`;
        isAssigned = true;
    }
    return isAssigned;
}

function findLastClassLineIndex(lines: string[]) {
    let lastClassLineIndex = -1;
    for (let i = 0; i < lines.length; i++) {
        const match = matchActiveClassLine(lines[i]);
        if (match)
            lastClassLineIndex = i;
    }
    return lastClassLineIndex;
}

function insertNewClassLine(lines: string[], nodeId: string, className: string) {
    const newLine = `class ${nodeId} ${className}`;
    const lastClassLineIndex = findLastClassLineIndex(lines);
    if (lastClassLineIndex === -1)
        lines.push(newLine);
    else
        lines.splice(lastClassLineIndex + 1, 0, newLine);
}

export function buildSourceWithAssignedClass(source: string, nodeId: string, className: string | null) {
    const unmarkedLines = buildLinesWithoutNodeMarks(source.split('\n'), nodeId);
    const lines = buildLinesWithoutNodeClass(unmarkedLines, nodeId);
    if (className === null)
        return lines.join('\n');
    const isAssigned = updateClassLinesOfName(lines, nodeId, className);
    if (!isAssigned)
        insertNewClassLine(lines, nodeId, className);
    return lines.join('\n');
}
