import { codeBox } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { applyTypeMetadata, buildSourceInCurrentFileFormat, splitEditorMetadata } from '../../model/editorMetadata.ts';
import { render } from '../../views/main-diagram/render.ts';
import { resetEditorHistory } from '../edit/editorHistory.ts';
import { DiagramSaveState, setLastSavedDiagramText } from './diagramSaveState.ts';
// import { rewriteDecisionsAsHexagons } from './editor-actions.ts';

class DeclinedDiskTextMemory {
    private static instance = new DeclinedDiskTextMemory();
    public declinedDiskText: string | null = null;
    private constructor() {}
    public static getInstance(): DeclinedDiskTextMemory {
        return DeclinedDiskTextMemory.instance;
    }
}
class WatchedDiagramNameMemory {
    private static instance = new WatchedDiagramNameMemory();
    public watchedDiagramName: string | null = null;
    private constructor() {}
    public static getInstance(): WatchedDiagramNameMemory {
        return WatchedDiagramNameMemory.instance;
    }
}

export function getWatchedDiagramName(): string | null {
    return WatchedDiagramNameMemory.getInstance().watchedDiagramName;
}

export function createDiagramWatcher(name: string, watchUrl = '/api/watch/' + encodeURIComponent(name), diskUrl = '/api/diagrams/' + encodeURIComponent(name)) {
    const state = getState();
    if (state.watcher)
        state.watcher.close();
    WatchedDiagramNameMemory.getInstance().watchedDiagramName = name;
    DeclinedDiskTextMemory.getInstance().declinedDiskText = null;
    const source = new EventSource(watchUrl);
    state.watcher = source;
    const refresh = () => refreshEditorFromDisk(source, diskUrl);
    source.onmessage = refresh;
    source.onopen = refresh;
}

async function refreshEditorFromDisk(source: EventSource, diskUrl: string) {
    const versionAtFetchStart = DiagramSaveState.getInstance().saveVersion;
    const saveInFlightAtFetchStart = DiagramSaveState.getInstance().pendingSaveCount > 0;
    const diagramResponse = await fetch(diskUrl);
    // A deleted file: the editor keeps its text.
    if (diagramResponse.status === 404)
        return;
    // const text = buildSourceInCurrentFileFormat(await diagramResponse.text());
    const diskText = await diagramResponse.text();
    const text = buildSourceInCurrentFileFormat(diskText);
    const isRefreshUnneeded = isStaleWatcherOrOwnSave(source, versionAtFetchStart, saveInFlightAtFetchStart, diskText, text);
    if (isRefreshUnneeded)
        return;
    applyDiskTextToEditor(text);
    // await rewriteDecisionsAsHexagons();
}

function isStaleWatcherOrOwnSave(source: EventSource, versionAtFetchStart: number, saveInFlightAtFetchStart: boolean, diskText: string, text: string): boolean {
    const state = getState();
    if (state.watcher !== source)
        return true;
    // The server may answer this GET from the file before that save's PUT lands, returning pre-edit text.
    if (saveInFlightAtFetchStart)
        return true;
    // A save, not an external edit, triggered this notification.
    const diagramSaveState = DiagramSaveState.getInstance();
    if (diagramSaveState.pendingSaveCount > 0)
        return true;
    if (diagramSaveState.saveVersion !== versionAtFetchStart)
        return true;
    // The editor's own save: the conversion must not change typed lines under the user.
    if (diskText === diagramSaveState.lastSavedDiagramText)
        return true;
    return text === diagramSaveState.lastSavedDiagramText;
}

function applyDiskTextToEditor(text: string) {
    if (text !== codeBox.value) {
        const hasUnsavedEdits = codeBox.value !== DiagramSaveState.getInstance().lastSavedDiagramText;
        if (hasUnsavedEdits) {
            const isLoadApproved = isDiskTextLoadApproved(text);
            if (!isLoadApproved)
                return;
        }
        replaceEditorText(text);
    }
    setLastSavedDiagramText(text);
    render();
}

function replaceEditorText(text: string) {
    applyTypeMetadata(splitEditorMetadata(text).metadata);
    codeBox.value = text;
    resetEditorHistory(text);
}

function isDiskTextLoadApproved(text: string): boolean {
    const memory = DeclinedDiskTextMemory.getInstance();
    // One save can fire several watch events; do not ask again for text the user already declined.
    if (text === memory.declinedDiskText)
        return false;
    const loadsDiskVersion = window.confirm('This file changed on disk. OK loads the disk version. Cancel keeps your unsaved edits.');
    if (!loadsDiskVersion)
        memory.declinedDiskText = text;
    return loadsDiskVersion;
}
