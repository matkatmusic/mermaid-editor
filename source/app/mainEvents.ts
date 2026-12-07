// import { MAIN_ZOOM_STEP, chosenAnswers, phonePath, state } from './state.ts';
// import { applyTypeMetadata } from '../model/editor-metadata.ts';
// import { codeBox, drawer, drawerToggle, nextDecisionBtn, openFileBtn, outputBox, phoneDiagramBox, previousDecisionBtn, searchClearBtn, searchInput, searchNextBtn, searchPreviousBtn, selectBox, statusBox, zoomInBtn, zoomOutBtn, zoomResetBtn } from './dom.ts';
// import { applyMainViewport, loadList, resetEditorHistory, setDrawerOpen } from '../views/header-bar/diagramIo.ts';
// import { getEditorGraph } from '../model/editorGraph.ts';
// import { loadDiagram } from '../actions/file/diagramLoad.ts';
// import { saveDiagram } from '../actions/file/diagramSave.ts';
// import { openFileFromDialog } from '../actions/file/openFile.ts';
// import { render } from '../views/main-diagram/render.ts';
// import { moveToDecision } from '../actions/navigation/decision-nav.ts';
// import { clearSearch, executeSearch, moveSearchSelection } from '../actions/navigation/nodeSearch.ts';
// import { setMainZoomPercent } from '../views/main-diagram/zoom.ts';
// import { applyPathHighlight } from '../views/main-diagram/renderHelpers.ts';

// openFileBtn.addEventListener('click', () => openFileInput.click());
// openFileInput.addEventListener('change', async () => {
//   const file = openFileInput.files![0];
//   if (!file)
//     return;
//   if (state.watcher)
//     state.watcher.close();
//   state.currentName = null;
//   state.phoneFocusNodeId = null;
//   state.phoneFocusUsesDecisionContext = false;
//   state.phonePreviewChoiceId = null;
//   state.diagramScale = null;
//   state.currentDecisionId = null;
//   codeBox.value = await file.text();
//   restoreTypeMetadata(splitEditorMetadata(codeBox.value).metadata);
//   resetEditorHistory(codeBox.value);
//   selectBox.value = '';
//   render();
//   loadList();
//   setDrawerOpen(true);
//   openFileInput.value = '';
// });
