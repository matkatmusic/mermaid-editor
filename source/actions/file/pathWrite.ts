import { setStatus } from '../../views/header-bar/diagramIo.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { buildChosenPathSource, findNextPathFileName, getChosenPathIds } from '../../model/pathExport.ts';
import { codeBox } from '../../app/dom.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';

// declare global {
//     interface Window {
//         showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FileSystemDirectoryHandle>;
//     }
// }
interface DirectoryPickerWindow extends Window {
    showDirectoryPicker(options: { mode: 'readwrite' }): Promise<FileSystemDirectoryHandle>;
}

export async function writeToServerDiagrams(diagramName: string, source: string) {
    const listResponse = await fetch('/api/diagrams');
    const existingNames: string[] = await listResponse.json();
    const fileName = findNextPathFileName(diagramName.replace(/\.mmd$/, ''), existingNames);
    const response = await fetch('/api/diagrams/' + encodeURIComponent(fileName), { method: 'PUT', body: source });
    if (!response.ok)
        throw new Error(`Writing ${fileName} failed: ${response.status} ${await response.text()}`);
    setStatus('Wrote ' + fileName);
}

// Chrome hides the opened file's folder, so ask for it once per opened file. False when canceled.
export async function selectPathFolder(): Promise<boolean> {
    const state = getState();
    if (state.pathFolderHandle)
        return true;
    try {
    // state.pathFolderHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
        // state.pathFolderHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        state.pathFolderHandle = await (window as unknown as DirectoryPickerWindow).showDirectoryPicker({ mode: 'readwrite' });
    }
    catch (error) {
        const isUserCancel = (error as DOMException).name === 'AbortError';
        if (!isUserCancel)
            throw error;
        return false;
    }
    return true;
}

async function listFolderNames(folder: FileSystemDirectoryHandle): Promise<string[]> {
    const names: string[] = [];
    for await (const name of folder.keys())
        names.push(name);
    return names;
}

export async function writeToOpenedFileFolder(openedFileName: string, source: string) {
    const hasFolder = await selectPathFolder();
    if (!hasFolder) {
        console.log('User canceled Write chosen path');
        return;
    }
    const state = getState();
    const folder = state.pathFolderHandle!;
    const existingNames = await listFolderNames(folder);
    const fileName = findNextPathFileName(openedFileName.replace(/\.mmd$/, ''), existingNames);
    const fileHandle = await folder.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(source);
    await writable.close();
    setStatus('Wrote ' + fileName);
}

export async function writeChosenPath() {
    // const source = buildChosenPathSource(getChosenPathIds());
    const state = getState();
    const phonePath = getPhonePath();
    const graph = getEditorGraph();
    const ids = getChosenPathIds(parseEdges(codeBox.value), graph, phonePath, state.phoneStartNodeId);
    const source = buildChosenPathSource(ids, graph);
    if (state.currentName) {
        await writeToServerDiagrams(state.currentName, source);
        return;
    }
    const openedFileName = state.openedFileHandle?.name ?? state.loadedPath?.split('/').pop();
    if (!openedFileName)
        throw new Error('Save the diagram before writing a chosen path');
    await writeToOpenedFileFolder(openedFileName, source);
}
