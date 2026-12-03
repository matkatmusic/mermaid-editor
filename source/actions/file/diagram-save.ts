import { codeBox } from '../../app/dom.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
import { state } from '../../app/state.ts';
import { applyTypeMetadata, buildSourceInCurrentFileFormat, splitEditorMetadata } from '../../model/editor-metadata.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { loadList, resetEditorHistory, setStatus } from '../../views/header-bar/diagram-io.ts';
import { loadList, setStatus } from '../../views/header-bar/diagram-io.ts';
import { resetEditorHistory } from '../edit/editor-history.ts';
import { addSubgraphPrefixesToSaveText } from '../edit/editor-rename.ts';
// import { rewriteDecisionsAsHexagons } from './editor-actions.ts';

declare global {
  interface Window {
    showSaveFilePicker(options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }): Promise<FileSystemFileHandle>;
  }
}

let lastSavedDiagramText: string | null = null;
let declinedDiskText: string | null = null;
let watchedDiagramName: string | null = null;
// let pendingSaveCount = 0;
export let pendingSaveCount = 0;
let saveVersion = 0;

export function setLastSavedDiagramText(text: string) {
  lastSavedDiagramText = text;
}

export function createDiagramWatcher(name: string, watchUrl = '/api/watch/' + encodeURIComponent(name), diskUrl = '/api/diagrams/' + encodeURIComponent(name)) {
  if (state.watcher)
    state.watcher.close();
  watchedDiagramName = name;
  declinedDiskText = null;
  const source = new EventSource(watchUrl);
  state.watcher = source;
  const refresh = async () => {
    const versionAtFetchStart = saveVersion;
    const saveInFlightAtFetchStart = pendingSaveCount > 0;
    const diagramResponse = await fetch(diskUrl);
    // A deleted file: the editor keeps its text.
    if (diagramResponse.status === 404)
      return;
    // const text = buildSourceInCurrentFileFormat(await diagramResponse.text());
    const diskText = await diagramResponse.text();
    const text = buildSourceInCurrentFileFormat(diskText);
    const isStaleWatcher = state.watcher !== source;
    if (isStaleWatcher)
      return;
    // The server may answer this GET from the file before that save's PUT lands, returning pre-edit text.
    if (saveInFlightAtFetchStart)
      return;
    // A save, not an external edit, triggered this notification.
    if (pendingSaveCount > 0)
      return;
    if (saveVersion !== versionAtFetchStart)
      return;
    // The editor's own save: the conversion must not change typed lines under the user.
    if (diskText === lastSavedDiagramText)
      return;
    if (text === lastSavedDiagramText)
      return;
    if (text !== codeBox.value) {
      const hasUnsavedEdits = codeBox.value !== lastSavedDiagramText;
      if (hasUnsavedEdits) {
        // One save can fire several watch events; do not ask again for text the user already declined.
        if (text === declinedDiskText)
          return;
        const loadsDiskVersion = window.confirm('This file changed on disk. OK loads the disk version. Cancel keeps your unsaved edits.');
        if (!loadsDiskVersion) {
          declinedDiskText = text;
          return;
        }
      }
      applyTypeMetadata(splitEditorMetadata(text).metadata);
      codeBox.value = text;
      resetEditorHistory(text);
    }
    lastSavedDiagramText = text;
    render();
    // await rewriteDecisionsAsHexagons();
  };
  source.onmessage = refresh;
  source.onopen = refresh;
}

export const MMD_FILE_TYPES = [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }];

export async function saveDiagram() {
  const needsSaveAsDialog = !state.currentName && !state.openedFileHandle && !state.loadedPath;
  if (needsSaveAsDialog) {
    try {
      // state.openedFileHandle = await (window as any).showSaveFilePicker({ suggestedName: 'diagram.mmd', types: MMD_FILE_TYPES });
      state.openedFileHandle = await window.showSaveFilePicker({ suggestedName: 'diagram.mmd', types: MMD_FILE_TYPES });
    }
    catch (error) {
      const isUserCancel = (error as DOMException).name === 'AbortError';
      // The browser refuses the window when the last click is too old: the next edit asks again.
      const isWindowRefused = (error as DOMException).name === 'SecurityError';
      const hasNoChosenFile = isUserCancel || isWindowRefused;
      // if (!isUserCancel)
      if (!hasNoChosenFile)
        throw error;
      // console.log('User canceled Save');
      console.log('No file chosen for Save');
      return;
    }
  }
  // Every way to write the diagram passes here, after the Save As dialog, which needs the click of the user.
  await addSubgraphPrefixesToSaveText();
  const fileHandle = state.openedFileHandle;
  if (fileHandle) {
    const writable = await fileHandle.createWritable();
    await writable.write(codeBox.value);
    await writable.close();
    setStatus('Saved ' + fileHandle.name);
    return;
  }
  const hasNoName = !state.currentName;
  const hasLoadedPath = !!state.loadedPath;
  const savesToLoadedPath = hasNoName && hasLoadedPath;
  if (savesToLoadedPath) {
    pendingSaveCount++;
    saveVersion++;
    let devicePrefix = '';
    try {
      const openFileResponse = await fetch('/api/open-file?path=' + encodeURIComponent(state.loadedPath!), { method: 'PUT', body: codeBox.value });
      if (!openFileResponse.ok)
        throw new Error(await openFileResponse.text());
      // The server sends this name only for a file on a network volume.
      const deviceName = openFileResponse.headers.get('X-Device-Name');
      if (deviceName)
        devicePrefix = decodeURIComponent(deviceName) + ':';
    }
    finally {
      pendingSaveCount--;
    }
    lastSavedDiagramText = codeBox.value;
    // setStatus('Saved ' + state.loadedPath);
    setStatus('Saved ' + devicePrefix + state.loadedPath);
    return;
  }
  const name = state.currentName!;
  // let name = state.currentName;
  // if (!name) {
  //   name = prompt('Name this diagram (letters, numbers, - and _ only):');
  //   if (!name)
  //     return;
  //   const hasMmdExtension = name.endsWith('.mmd');
  //   if (!hasMmdExtension)
  //     name += '.mmd';
  // }
  lastSavedDiagramText = codeBox.value;
  pendingSaveCount++;
  saveVersion++;
  try {
    await fetch('/api/diagrams/' + encodeURIComponent(name), {
      method: 'PUT',
      body: codeBox.value,
    });
  }
  finally {
    pendingSaveCount--;
  }
  state.currentName = name;
  setStatus('Saved ' + name);
  loadList();
  // Don't reopen an already-watching watcher; that raced a stale onmessage against the new one.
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
document.getElementById('saveBtn')!.addEventListener('click', saveDiagram);

function saveOnCmdS(event: KeyboardEvent) {
  // if (!event.metaKey)
  if (!isCommandKeyHeld(event))
    return;
  if (event.key.toLowerCase() !== 's')
    return;
  event.preventDefault();
  document.getElementById('saveBtn')!.click();
}
document.addEventListener('keydown', saveOnCmdS);
