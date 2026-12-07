import { parsePropsLine } from './nodeProps.ts';
import type { EditorGraph } from './editorTypes.ts';
import { getClassLinePattern } from './classLines.ts';

function collectRemovedNodeIds(graph: EditorGraph, removedLineIndexes: Set<number>) {
    const removedNodeIds = new Set<string>();
    for (const node of graph.nodes.values()) {
        const isRemoved = removedLineIndexes.has(node.lineIndex);
        if (isRemoved)
            removedNodeIds.add(node.id);
    }
    return removedNodeIds;
}

function isIdDeclaredAgain(id: string, newLines: string[]) {
    const idPattern = new RegExp(`(?<!\\w)${id}(?!\\w)`);
    for (const line of newLines) {
        const isMatch = idPattern.test(line);
        if (isMatch)
            return true;
    }
    return false;
}

function isIdUsedByKeptEdge(graph: EditorGraph, removedLineIndexes: Set<number>, id: string) {
    // const isUsedByKeptEdge = graph.edges.some((edge) => !removedLineIndexes.has(edge.lineIndex) && (edge.from === id || edge.to === id));
    for (const edge of graph.allEdges) {
        const isRemovedEdge = removedLineIndexes.has(edge.lineIndex);
        if (isRemovedEdge)
            continue;
        const isFromId = edge.from === id;
        const isToId = edge.to === id;
        const isEdgeOfId = isFromId || isToId;
        if (isEdgeOfId)
            return true;
    }
    return false;
}

function collectDeletedNodeIds(graph: EditorGraph, removedLineIndexes: Set<number>, newLines: string[]) {
    const removedNodeIds = collectRemovedNodeIds(graph, removedLineIndexes);
    // A removed line can hold a node that stays: declared again in newLines or used by a kept edge.
    const deletedNodeIds = new Set<string>();
    for (const id of removedNodeIds) {
        const isDeclaredAgain = isIdDeclaredAgain(id, newLines);
        if (isDeclaredAgain)
            continue;
        const isUsedByKeptEdge = isIdUsedByKeptEdge(graph, removedLineIndexes, id);
        if (!isUsedByKeptEdge)
            deletedNodeIds.add(id);
    }
    return deletedNodeIds;
}

function isLineOfDeletedNode(line: string, deletedNodeIds: Set<string>) {
    // const note = parseNoteLine(line);
    // const isNoteOfRemovedNode = !!note && deletedNodeIds.has(note.id);
    // const size = parseSizeLine(line);
    // const isSizeOfRemovedNode = !!size && deletedNodeIds.has(size.id);
    // const align = parseAlignLine(line);
    // const isAlignOfRemovedNode = !!align && deletedNodeIds.has(align.id);
    const props = parsePropsLine(line);
    const isPropsOfRemovedNode = !!props && deletedNodeIds.has(props.blockId);
    if (isPropsOfRemovedNode)
        return true;
    // A line that holds only the name of a removed block would draw the block again.
    return deletedNodeIds.has(line.trim().replace(/;$/, ''));
}

function filterIdsNotDeleted(ids: string[], deletedNodeIds: Set<string>) {
    const remainingIds: string[] = [];
    for (const id of ids) {
        const isDeleted = deletedNodeIds.has(id);
        if (!isDeleted)
            remainingIds.push(id);
    }
    return remainingIds;
}

function appendClassLineWithoutDeletedIds(kept: string[], line: string, deletedNodeIds: Set<string>) {
    const classMatch = line.match(getClassLinePattern());
    if (!classMatch) {
        kept.push(line);
        return;
    }
    const namedIds = classMatch[2].split(',');
    const remainingIds = filterIdsNotDeleted(namedIds, deletedNodeIds);
    if (remainingIds.length === namedIds.length) {
        kept.push(line);
        return;
    }
    if (remainingIds.length > 0)
        kept.push(`${classMatch[1]}class ${remainingIds.join(',')} ${classMatch[3]}`);
}

function collectKeptLines(graph: EditorGraph, removedLineIndexes: Set<number>, deletedNodeIds: Set<string>) {
    const kept: string[] = [];
    for (let lineIndex = 0; lineIndex < graph.lines.length; lineIndex++) {
        const isRemoved = removedLineIndexes.has(lineIndex);
        if (isRemoved)
            continue;
        const isOfDeletedNode = isLineOfDeletedNode(graph.lines[lineIndex], deletedNodeIds);
        if (isOfDeletedNode)
            continue;
        appendClassLineWithoutDeletedIds(kept, graph.lines[lineIndex], deletedNodeIds);
    }
    return kept;
}

function findClassBlockStart(lines: string[]) {
    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        const isClassDef = trimmed.startsWith('classDef');
        const isClassAssignment = trimmed.startsWith('class ');
        const isClassLine = isClassDef || isClassAssignment;
        if (isClassLine)
            return i;
    }
    return -1;
}

// New nodes go before the class block; mermaid drops classes stated before a node's declaration.
export function buildSourceWithLinesReplaced(graph: EditorGraph, removedLineIndexes: Set<number>, newLines: string[]) {
    // const removedWithNotes = new Set(removedLineIndexes);
    // for (const removedIndex of removedLineIndexes) {
    //   for (let i = removedIndex - 1; i >= 0 && graph.lines[i].trim().startsWith(NOTE_PREFIX); i--)
    //     removedWithNotes.add(i);
    // }
    const deletedNodeIds = collectDeletedNodeIds(graph, removedLineIndexes, newLines);
    const kept = collectKeptLines(graph, removedLineIndexes, deletedNodeIds);
    const classBlockStart = findClassBlockStart(kept);
    if (classBlockStart === -1)
        return [...kept, ...newLines].join('\n');
    return [...kept.slice(0, classBlockStart), ...newLines, ...kept.slice(classBlockStart)].join('\n');
}
