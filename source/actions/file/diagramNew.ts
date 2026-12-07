import { codeBox, copyFilePathBtn, currentFileName, statusBox } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { applyTypeMetadata } from '../../model/editorMetadata.ts';
import { render } from '../../views/main-diagram/render.ts';
import { applyMainViewport } from '../../views/main-diagram/zoom.ts';
import { loadList } from '../../views/header-bar/diagramIo.ts';
import { resetEditorHistory } from '../edit/editorHistory.ts';
import { setDrawerOpen } from '../../views/editor-drawer/drawerOpen.ts';
import { getDefaultClassLines } from '../../model/classLines.ts';
import { setViewChoicesFromMetadata } from '../../views/header-bar/viewChoices.ts';
import { closeDiagramWatcher } from './diagramLoad.ts';

function resetNewDiagramState() {
    const state = getState();
    state.currentName = null;
    state.openedFileHandle = null;
    state.loadedPath = null;
    sessionStorage.removeItem('tabOpenedFile');
    statusBox.textContent = '';
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
    state.diagramScale = null;
    state.filteredRouteView = null;
    codeBox.readOnly = false;
    state.currentDecisionId = null;
}

async function resetEditorToNewDiagram() {
    closeDiagramWatcher();
    resetNewDiagramState();
    applyTypeMetadata(null);
    setViewChoicesFromMetadata(null);
    // codeBox.value = 'flowchart TD\n  B_NEW[New idea]';
    codeBox.value = ['flowchart TD', '  B_NEW[New idea]', ...getDefaultClassLines()].join('\n');
    resetEditorHistory(codeBox.value);
    await render();
    applyMainViewport(null, getEditorGraph());
    loadList();
    setDrawerOpen(true);
}

// function loadSelectedDiagram() {
//   loadDiagram(selectBox.value);
// }
// selectBox.addEventListener('change', loadSelectedDiagram);

// The tooltip text is the full file path, and a tooltip cannot be selected.
async function copyLoadedFilePath() {
    await navigator.clipboard.writeText(currentFileName.title);
}

function closeFileMenu() {
    (document.getElementById('fileMenu') as HTMLDetailsElement).open = false;
}

export function registerDiagramLoadListeners() {
    document.getElementById('newBtn')!.addEventListener('click', resetEditorToNewDiagram);
    currentFileName.addEventListener('dblclick', copyLoadedFilePath);
    copyFilePathBtn.addEventListener('click', copyLoadedFilePath);
    document.getElementById('fileMenuItems')!.addEventListener('click', closeFileMenu);
}
