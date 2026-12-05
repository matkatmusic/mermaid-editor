import { EDITOR_METADATA_FENCE, EDITOR_METADATA_WARNING } from './editor-types.ts';
import type { EditorMetadata } from './editor-types.ts';
// import { state } from '../app/state.ts';
// import { outputBox } from '../app/dom.ts';
import { buildSourceWithPropsLines, FILE_FORMAT_VERSION } from './file-format.ts';
// import { buildSourceWithOneClassPerClassDef } from './class-source.ts';
import { buildSourceWithClassLinesForClassMarks } from './class-mark-conversion.ts';
import { buildSourceWithOneClassPerClassDef } from './class-def-lines.ts';

export function splitEditorMetadata(source: string) {
    const headerPattern = /(?:^|\r?\n)%%%%====\r?\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\r?\n%% (\{[^\r\n]*\})\r?\n%%%%====/g;
    const matches = [...source.matchAll(headerPattern)];
    if (matches.length === 0)
        return { source, metadata: null as EditorMetadata | null };
    const metadata = parseEditorMetadataJson(matches[matches.length - 1][1]);
    return { source: source.replace(headerPattern, '').replace(/\s+$/, ''), metadata };
}

function getLastSelectedNodeId(value: unknown) {
    if (typeof value === 'string')
        return value;
    return null;
}

function buildEditorMetadataFromParsed(parsed: Partial<Record<keyof EditorMetadata, unknown>>): EditorMetadata {
    return {
        fileFormatVersion: typeof parsed.fileFormatVersion === 'number' ? parsed.fileFormatVersion : undefined,
        lastSelectedNodeId: getLastSelectedNodeId(parsed.lastSelectedNodeId),
        outputScrollLeft: typeof parsed.outputScrollLeft === 'number' ? parsed.outputScrollLeft : undefined,
        outputScrollTop: typeof parsed.outputScrollTop === 'number' ? parsed.outputScrollTop : undefined,
        mainZoomPercent: typeof parsed.mainZoomPercent === 'number' ? parsed.mainZoomPercent : undefined,
        phoneViewShown: typeof parsed.phoneViewShown === 'boolean' ? parsed.phoneViewShown : undefined,
        drawerFontSizePx: typeof parsed.drawerFontSizePx === 'number' ? parsed.drawerFontSizePx : undefined,
        inspectorFontSizePx: typeof parsed.inspectorFontSizePx === 'number' ? parsed.inspectorFontSizePx : undefined,
        typeColors: getStringRecord(parsed.typeColors),
        nodeTypes: getStringRecord(parsed.nodeTypes),
    };
}

function parseEditorMetadataJson(json: string): EditorMetadata | null {
    try {
        const parsed: Partial<Record<keyof EditorMetadata, unknown>> | null = JSON.parse(json);
        const isObject = typeof parsed === 'object';
        const hasParsed = !!parsed;
        const isRecord = hasParsed && isObject;
        if (isRecord)
            return buildEditorMetadataFromParsed(parsed);
        return null;
    }
    catch {
    // A malformed generated trailer is discarded and replaced on the next save.
        return null;
    }
}

// export function buildSourceWithMetadata(source: string) {
// export function buildSourceWithMetadata(source: string, viewState: Required<Pick<EditorMetadata, 'lastSelectedNodeId' | 'outputScrollLeft' | 'outputScrollTop' | 'mainZoomPercent'>>) {
export function buildSourceWithMetadata(source: string, viewState: Required<Pick<EditorMetadata, 'lastSelectedNodeId' | 'outputScrollLeft' | 'outputScrollTop' | 'mainZoomPercent' | 'phoneViewShown' | 'drawerFontSizePx' | 'inspectorFontSizePx'>>) {
    const body = splitEditorMetadata(source).source;
    const metadata: EditorMetadata = {
        fileFormatVersion: FILE_FORMAT_VERSION,
        // lastSelectedNodeId: state.selectedEditorNodeId,
        // outputScrollLeft: outputBox.scrollLeft,
        // outputScrollTop: outputBox.scrollTop,
        // mainZoomPercent: state.mainZoomPercent,
        lastSelectedNodeId: viewState.lastSelectedNodeId,
        outputScrollLeft: viewState.outputScrollLeft,
        outputScrollTop: viewState.outputScrollTop,
        mainZoomPercent: viewState.mainZoomPercent,
        phoneViewShown: viewState.phoneViewShown,
        drawerFontSizePx: viewState.drawerFontSizePx,
        inspectorFontSizePx: viewState.inspectorFontSizePx,
    // Retired: typeColors/nodeTypes metadata is no longer written; color lives in classDef/class lines.
    // typeColors: state.typeColors,
    // nodeTypes: state.nodeTypes,
    };
    return `${body}\n${EDITOR_METADATA_FENCE}\n%% ${EDITOR_METADATA_WARNING}\n%% ${JSON.stringify(metadata)}\n${EDITOR_METADATA_FENCE}`;
}

// A file with no version in its footer, or no footer, has the old size, align and note lines.
export function buildSourceInCurrentFileFormat(text: string) {
    const { metadata } = splitEditorMetadata(text);
    // A classDef with several names is split in a file of each version.
    // const splitText = buildSourceWithOneClassPerClassDef(text);
    const splitText = buildSourceWithClassLinesForClassMarks(buildSourceWithOneClassPerClassDef(text));
    // if (metadata?.fileFormatVersion !== undefined)
    //   return text;
    // return buildSourceWithPropsLines(text);
    if (metadata?.fileFormatVersion !== undefined)
        return splitText;
    return buildSourceWithPropsLines(splitText);
}

export function getStringRecord(value: unknown) {
    const isMissing = !value;
    const isNotObject = typeof value !== 'object';
    const isMissingOrNotObject = isMissing || isNotObject;
    const isArray = Array.isArray(value);
    const isInvalid = isMissingOrNotObject || isArray;
    if (isInvalid)
        return undefined;
    const result: Record<string, string> = {};
    // for (const [key, entry] of Object.entries(value)) {
    for (const [key, entry] of Object.entries(value as object) as [string, unknown][]) {
        if (typeof entry === 'string')
            result[key] = entry;
    }
    return result;
}

export function applyTypeMetadata(metadata: EditorMetadata | null) {
    // No-op: colors now come from classDef/class lines, not saved metadata.
}
