import { codeBox } from '../../app/dom.ts';
import { isCommandKeyHeld } from '../../model/keyNames.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
// import { loadList, resetEditorHistory, setStatus } from '../../views/header-bar/diagramIo.ts';
import { loadList, setStatus } from '../../views/header-bar/diagramIo.ts';
import { addSubgraphPrefixesToSaveText } from '../edit/editorSubgraphRename.ts';
import { addPendingSave, removePendingSave,setLastSavedDiagramText } from './diagramSaveState.ts';
import { createDiagramWatcher, getWatchedDiagramName } from './diagramWatcher.ts';
import { selectSaveFileHandle } from './diagramSavePicker.ts';

async function saveToOpenedFileHandle(): Promise<boolean> {
    const state = getState();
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
    const state = getState();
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
    const state = getState();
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
    const state = getState();
    const hasNoWatcher = !state.watcher;
    if (hasNoWatcher) {
        createDiagramWatcher(name);
    }
    else {
        const isWatchingSomethingElse = getWatchedDiagramName() !== name;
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
    const state = getState();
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
    const state = getState();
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
