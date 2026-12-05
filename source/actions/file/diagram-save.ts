import { codeBox } from '../../app/dom.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
import { state } from '../../app/state.ts';
// import { loadList, resetEditorHistory, setStatus } from '../../views/header-bar/diagram-io.ts';
import { loadList, setStatus } from '../../views/header-bar/diagram-io.ts';
import { addSubgraphPrefixesToSaveText } from '../edit/editor-subgraph-rename.ts';
import { addPendingSave, removePendingSave,setLastSavedDiagramText } from './diagram-save-state.ts';
import { createDiagramWatcher, watchedDiagramName } from './diagram-watcher.ts';

// declare global {
//     interface Window {
//         showSaveFilePicker(options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }): Promise<FileSystemFileHandle>;
//     }
// }

interface SaveFilePickerWindow extends Window {
    showSaveFilePicker(options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }): Promise<FileSystemFileHandle>;
}

// export const MMD_FILE_TYPES = [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }];
export function getMmdFileTypes() {
    return [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }];
}

// The browser refuses the window when the last click is too old: the next edit asks again.
function isMissingFileChoice(error: unknown): boolean {
    const isUserCancel = (error as DOMException).name === 'AbortError';
    const isWindowRefused = (error as DOMException).name === 'SecurityError';
    return isUserCancel || isWindowRefused;
}

// state.openedFileHandle = await (window as any).showSaveFilePicker({ suggestedName: 'diagram.mmd', types: MMD_FILE_TYPES });
// if (!isUserCancel)
// console.log('User canceled Save');
async function selectSaveFileHandle(): Promise<boolean> {
    try {
        const pickerWindow = window as unknown as SaveFilePickerWindow;
        state.openedFileHandle = await pickerWindow.showSaveFilePicker({ suggestedName: 'diagram.mmd', types: getMmdFileTypes() });
        return true;
    }
    catch (error) {
        const hasNoChosenFile = isMissingFileChoice(error);
        if (!hasNoChosenFile)
            throw error;
        console.log('No file chosen for Save');
        return false;
    }
}

async function saveToOpenedFileHandle(): Promise<boolean> {
    const fileHandle = state.openedFileHandle;
    if (!fileHandle)
        return false;
    const writable = await fileHandle.createWritable();
    await writable.write(codeBox.value);
    await writable.close();
    setStatus('Saved ' + fileHandle.name);
    return true;
}

// The server sends the device name only for a file on a network volume.
function getDevicePrefix(openFileResponse: Response): string {
    const deviceName = openFileResponse.headers.get('X-Device-Name');
    if (deviceName)
        return decodeURIComponent(deviceName) + ':';
    return '';
}

async function writeTextToLoadedPath(): Promise<string> {
    addPendingSave();
    let devicePrefix = '';
    try {
        const openFileResponse = await fetch('/api/open-file?path=' + encodeURIComponent(state.loadedPath!), { method: 'PUT', body: codeBox.value });
        if (!openFileResponse.ok)
            throw new Error(await openFileResponse.text());
        devicePrefix = getDevicePrefix(openFileResponse);
    }
    finally {
        removePendingSave();
    }
    return devicePrefix;
}

async function saveToLoadedPath(): Promise<boolean> {
    const hasNoName = !state.currentName;
    const hasLoadedPath = !!state.loadedPath;
    const savesToLoadedPath = hasNoName && hasLoadedPath;
    if (!savesToLoadedPath)
        return false;
    const devicePrefix = await writeTextToLoadedPath();
    setLastSavedDiagramText(codeBox.value);
    // setStatus('Saved ' + state.loadedPath);
    setStatus('Saved ' + devicePrefix + state.loadedPath);
    return true;
}

async function writeTextToDiagramName(name: string) {
    addPendingSave();
    try {
        await fetch('/api/diagrams/' + encodeURIComponent(name), {
            method: 'PUT',
            body: codeBox.value,
        });
    }
    finally {
        removePendingSave();
    }
}

// Don't reopen an already-watching watcher; that raced a stale onmessage against the new one.
function updateWatcherAfterSave(name: string) {
    const hasNoWatcher = !state.watcher;
    if (hasNoWatcher) {
        createDiagramWatcher(name);
    }
    else {
        const isWatchingSomethingElse = watchedDiagramName !== name;
        if (isWatchingSomethingElse)
            createDiagramWatcher(name);
    }
}

// let name = state.currentName;
// if (!name) {
//   name = prompt('Name this diagram (letters, numbers, - and _ only):');
//   if (!name)
//     return;
//   const hasMmdExtension = name.endsWith('.mmd');
//   if (!hasMmdExtension)
//     name += '.mmd';
// }
async function saveToCurrentName() {
    const name = state.currentName!;
    setLastSavedDiagramText(codeBox.value);
    await writeTextToDiagramName(name);
    state.currentName = name;
    setStatus('Saved ' + name);
    loadList();
    updateWatcherAfterSave(name);
}

async function saveToLoadedPathOrCurrentName() {
    const wasSavedToLoadedPath = await saveToLoadedPath();
    if (wasSavedToLoadedPath)
        return;
    await saveToCurrentName();
}

// Every write passes the prefix step after the Save As dialog, which needs the user click.
export async function saveDiagram() {
    const needsSaveAsDialog = !state.currentName && !state.openedFileHandle && !state.loadedPath;
    if (needsSaveAsDialog) {
        const hasChosenFile = await selectSaveFileHandle();
        if (!hasChosenFile)
            return;
    }
    await addSubgraphPrefixesToSaveText();
    const wasSavedToFileHandle = await saveToOpenedFileHandle();
    if (wasSavedToFileHandle)
        return;
    await saveToLoadedPathOrCurrentName();
}

function saveOnCmdS(event: KeyboardEvent) {
    // if (!event.metaKey)
    const isCommandHeld = isCommandKeyHeld(event);
    if (!isCommandHeld)
        return;
    const pressedKey = event.key.toLowerCase();
    if (pressedKey !== 's')
        return;
    event.preventDefault();
    document.getElementById('saveBtn')!.click();
}

export function registerDiagramSaveListeners() {
    document.getElementById('saveBtn')!.addEventListener('click', saveDiagram);
    document.addEventListener('keydown', saveOnCmdS);
}
