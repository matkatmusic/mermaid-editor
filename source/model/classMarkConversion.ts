import { getClassLinePattern, isCommented } from './classLines.ts';
import { findClassOfNode } from './classLookup.ts';
import { buildSourceWithAssignedClass } from './classAssignment.ts';
import { buildLineWithoutClassMarks, listClassMarks } from './classMarks.ts';

type ColorUse = ReturnType<typeof listClassMarks>[number];
type NodeIdTest = (nodeId: string) => boolean;

function listColorUsesOfLine(line: string) {
    const classMatch = line.match(getClassLinePattern());
    if (classMatch === null)
        return listClassMarks(line);
    const uses: ColorUse[] = [];
    for (const nodeId of classMatch[2].split(','))
        uses.push({ nodeId, className: classMatch[3] });
    return uses;
}

function addColorUsesOfLine(namesByNodeId: Map<string, Map<string, number>>, line: string, lineIndex: number) {
    for (const { nodeId, className } of listColorUsesOfLine(line)) {
        const names = namesByNodeId.get(nodeId) ?? new Map<string, number>();
        const nameIsNew = !names.has(className);
        if (nameIsNew)
            names.set(className, lineIndex);
        namesByNodeId.set(nodeId, names);
    }
}

// Each block with its color names from `class` lines and ":::" marks, and the first line of each name.
function listColorNamesOfBlocks(source: string) {
    const namesByNodeId = new Map<string, Map<string, number>>();
    for (const [lineIndex, line] of source.split('\n').entries()) {
        const lineIsCommented = isCommented(line);
        if (lineIsCommented)
            continue;
        addColorUsesOfLine(namesByNodeId, line, lineIndex);
    }
    return namesByNodeId;
}

export function findTwoColorNameProblems(source: string) {
    const problems: string[] = [];
    for (const [nodeId, names] of listColorNamesOfBlocks(source)) {
        if (names.size < 2)
            continue;
        const [[firstName], [secondName, lineIndex]] = names;
        problems.push(`Line ${lineIndex + 1}: block "${nodeId}" has two color names: "${firstName}" and "${secondName}". A block can have only one.`);
    }
    return problems;
}

function listMarksWithOneColorName(sourceLines: string[], isNodeWithOneColorName: NodeIdTest) {
    const marks: ColorUse[] = [];
    for (const line of sourceLines) {
        for (const mark of listClassMarks(line)) {
            const markHasOneColorName = isNodeWithOneColorName(mark.nodeId);
            if (markHasOneColorName)
                marks.push(mark);
        }
    }
    return marks;
}

function buildLinesWithoutClassMarks(sourceLines: string[], isNodeWithOneColorName: NodeIdTest) {
    const lines: string[] = [];
    for (const line of sourceLines)
        lines.push(buildLineWithoutClassMarks(line, isNodeWithOneColorName));
    return lines;
}

// The class tools read only `class` lines, so each ":::name" of a loaded file becomes one.
export function buildSourceWithClassLinesForClassMarks(source: string) {
    const colorNames = listColorNamesOfBlocks(source);
    // A block with two color names keeps its marks, so that the error can name them.
    const isNodeWithOneColorName = (nodeId: string) => colorNames.get(nodeId)!.size === 1;
    const sourceLines = source.split('\n');
    const marks = listMarksWithOneColorName(sourceLines, isNodeWithOneColorName);
    let result = buildLinesWithoutClassMarks(sourceLines, isNodeWithOneColorName).join('\n');
    for (const { nodeId, className } of marks) {
        const classOfNode = findClassOfNode(result, nodeId);
        if (classOfNode === null)
            result = buildSourceWithAssignedClass(result, nodeId, className);
    }
    return result;
}
