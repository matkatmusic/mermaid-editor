import { parseEditorGraph } from './editorGraphParse.ts';
import { encodeLabelLineBreaks } from './editorLabelText.ts';
import { parseAlignLine } from './node-align.ts';
import { parseNoteLine } from './nodeNote.ts';
import { buildSourceWithNodeProps } from './nodeProps.ts';
import type { NodeProps } from './nodeProps.ts';
import { parseSizeLine } from './node-size-lines.ts';

export function getFileFormatVersion() {
    return 2;
}

interface OldLineCollections {
    changesById: Map<string, Partial<NodeProps>>;
    noteLinesById: Map<string, string[]>;
    keptLines: string[];
}

// The first note format: no block id, so the line counts only when it sits directly above a declaration.
function getPositionalNotePrefix() {
    return '%% ==note==:';
}

function isPositionalNoteLine(line: string) {
    const trimmedLine = line.trim();
    return trimmedLine.startsWith(getPositionalNotePrefix());
}

function getPositionalNoteText(line: string) {
    const prefixLength = getPositionalNotePrefix().length;
    const trimmedLine = line.trim();
    const textAfterPrefix = trimmedLine.slice(prefixLength);
    return textAfterPrefix.trim();
}

function findPositionalNoteOwners(lines: string[], nodes: Iterable<{ id: string; lineIndex: number }>) {
    const positionalNoteOwners = new Map<number, string>();
    for (const node of nodes) {
        for (let i = node.lineIndex - 1; i >= 0 && isPositionalNoteLine(lines[i]); i--)
            positionalNoteOwners.set(i, node.id);
    }
    return positionalNoteOwners;
}

function addChanges(collections: OldLineCollections, id: string, changes: Partial<NodeProps>) {
    collections.changesById.set(id, { ...collections.changesById.get(id), ...changes });
}

function addNoteLine(collections: OldLineCollections, id: string, text: string) {
    collections.noteLinesById.set(id, [...collections.noteLinesById.get(id) ?? [], text]);
}

function collectNoteLine(line: string, ownerId: string | undefined, collections: OldLineCollections) {
    if (ownerId) {
        addNoteLine(collections, ownerId, getPositionalNoteText(line));
        return true;
    }
    const note = parseNoteLine(line);
    if (note) {
        addNoteLine(collections, note.id, note.text);
        return true;
    }
    return false;
}

function collectSizeOrAlignLine(line: string, collections: OldLineCollections) {
    const size = parseSizeLine(line);
    if (size) {
        addChanges(collections, size.id, { width: size.width, height: size.height });
        return true;
    }
    const align = parseAlignLine(line);
    if (align) {
        addChanges(collections, align.id, { alignment: align.alignment, justification: align.justification });
        return true;
    }
    return false;
}

function collectOldLine(line: string, ownerId: string | undefined, collections: OldLineCollections) {
    const isNoteLine = collectNoteLine(line, ownerId, collections);
    if (isNoteLine)
        return;
    const isSizeOrAlignLine = collectSizeOrAlignLine(line, collections);
    if (isSizeOrAlignLine)
        return;
    collections.keptLines.push(line);
}

function addNoteChanges(collections: OldLineCollections) {
    for (const [id, noteLines] of collections.noteLinesById) {
        const joined = noteLines.join('\n');
        const noteText = encodeLabelLineBreaks(joined, joined);
        if (noteText)
            addChanges(collections, id, { note: noteText });
    }
}

function buildSourceWithChanges(collections: OldLineCollections) {
    let convertedSource = collections.keptLines.join('\n');
    for (const [id, changes] of collections.changesById)
        convertedSource = buildSourceWithNodeProps(convertedSource, id, changes);
    return convertedSource;
}

// Turns the old size, align and note lines into one props line per block.
export function buildSourceWithPropsLines(source: string) {
    const { graph } = parseEditorGraph(source);
    const positionalNoteOwners = findPositionalNoteOwners(graph.lines, graph.nodes.values());
    const collections: OldLineCollections = { changesById: new Map(), noteLinesById: new Map(), keptLines: [] };
    for (let lineIndex = 0; lineIndex < graph.lines.length; lineIndex++)
        collectOldLine(graph.lines[lineIndex], positionalNoteOwners.get(lineIndex), collections);
    addNoteChanges(collections);
    return buildSourceWithChanges(collections);
}
