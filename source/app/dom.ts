import './pageShellOnLoad.ts';
import { SourceEditor } from '../views/editor-drawer/sourceEditor.ts';
// import { LABEL_MARGIN_X } from '../model/node-size.ts';
// declare const mermaid: any;
// declare const mermaid: import('mermaid').Mermaid;

export * from './domInspectorElements.ts';

/*
  eslint-disable no-restricted-syntax -- more than 100 files import these values by name
*/
// export const darkModeToggle = document.getElementById('darkModeToggle') as HTMLInputElement;
export const lightDarkModeBtn = document.getElementById('lightDarkModeBtn') as HTMLButtonElement;
export const editorUndoBtn = document.getElementById('editorUndoBtn') as HTMLButtonElement;
export const editorRedoBtn = document.getElementById('editorRedoBtn') as HTMLButtonElement;
// export const codeBox = document.getElementById('code') as HTMLTextAreaElement;
// export const sourceGutter = document.getElementById('sourceGutter')!;
export const codeBox = new SourceEditor(document.getElementById('code')!);
export const diagramBox = document.getElementById('diagram')!;
export const errorBox = document.getElementById('error')!;
export const errorLog = document.getElementById('errorLog')!;
export const statusBox = document.getElementById('status')!;
// export const selectBox = document.getElementById('diagramSelect') as HTMLSelectElement;
export const currentFileName = document.getElementById('currentFileName')!;
export const copyFilePathBtn = document.getElementById('copyFilePathBtn') as HTMLButtonElement;
export const drawer = document.getElementById('drawer')!;
export const drawerToggle = document.getElementById('drawerToggle')!;
export const openFileBtn = document.getElementById('openFileBtn')!;
export const openFileInput = document.getElementById('openFileInput') as HTMLInputElement;
export const mainBox = document.getElementById('main')!;
export const outputBox = document.getElementById('output')!;
export const multiSelectBadge = document.getElementById('multiSelectBadge')!;
// export const linkNodesHint = document.getElementById('linkNodesHint')!;
export const notInDiagramPopup = document.getElementById('notInDiagramPopup')!;
export const phoneDiagramBox = document.getElementById('phoneDiagram')!;
export const previousDecisionBtn = document.getElementById('previousDecisionBtn')!;
export const nextDecisionBtn = document.getElementById('nextDecisionBtn')!;
export const decisionCounter = document.getElementById('decisionCounter')!;
export const openFileMessage = document.getElementById('openFileMessage')!;
export const zoomInBtn = document.getElementById('zoomInBtn') as HTMLButtonElement;
export const zoomOutBtn = document.getElementById('zoomOutBtn') as HTMLButtonElement;
export const zoomResetBtn = document.getElementById('zoomResetBtn') as HTMLButtonElement;
export const zoomLevel = document.getElementById('zoomLevel')!;
export const functionsOnlyToggle = document.getElementById('functionsOnlyToggle') as HTMLInputElement;
// export const copyIdOnSelectBtn = document.getElementById('copyIdOnSelectBtn') as HTMLButtonElement;
// export const copyIdOnSelectToggle =document.getElementById('copyIdOnSelectToggle') as HTMLInputElement;
// export const onePathViewBtn = document.getElementById('onePathViewBtn') as HTMLButtonElement;
export const filteredRouteViewSelect = document.getElementById('filteredRouteViewSelect') as HTMLSelectElement;
export const filteredRouteViewControls = document.getElementById('filteredRouteViewControls')!;
export const previousViewPathBtn = document.getElementById('previousViewPathBtn') as HTMLButtonElement;
export const viewPathLabel = document.getElementById('viewPathLabel')!;
export const nextViewPathBtn = document.getElementById('nextViewPathBtn') as HTMLButtonElement;
// export const fullDiagramBtn = document.getElementById('fullDiagramBtn') as HTMLButtonElement;
// export const downstreamViewBtn = document.getElementById('downstreamViewBtn') as HTMLButtonElement;
export const downstreamViewControls = document.getElementById('downstreamViewControls')!;
export const backDownstreamViewBtn = document.getElementById('backDownstreamViewBtn') as HTMLButtonElement;
export const resetDownstreamViewBtn = document.getElementById('resetDownstreamViewBtn') as HTMLButtonElement;
export const copyPathCommandBtn = document.getElementById('copyPathCommandBtn') as HTMLButtonElement;
export const copyDownstreamCommandBtn = document.getElementById('copyDownstreamCommandBtn') as HTMLButtonElement;
export const searchInput = document.getElementById('searchInput') as HTMLInputElement;
export const searchClearBtn = document.getElementById('searchClearBtn') as HTMLButtonElement;
export const searchPreviousBtn = document.getElementById('searchPreviousBtn') as HTMLButtonElement;
export const searchNextBtn = document.getElementById('searchNextBtn') as HTMLButtonElement;
export const searchCounter = document.getElementById('searchCounter')!;
export const viewportMenu = document.getElementById('viewportMenu')!;
export const actionMenuPicture = document.getElementById('actionMenuPicture')!;
// export const addDecisionBlockMenuBtn = document.getElementById('addDecisionBlockMenuBtn') as HTMLButtonElement;
// export const addStaticBlockMenuBtn = document.getElementById('addStaticBlockMenuBtn') as HTMLButtonElement;
/*
  eslint-enable no-restricted-syntax
*/

export function isTextBoxTarget(target: EventTarget | null) {
    const element = target as HTMLElement;
    const isInput = element.tagName === 'INPUT';
    const isTextarea = element.tagName === 'TEXTAREA';
    const isSelect = element.tagName === 'SELECT';
    return isInput || isTextarea || isSelect || element.isContentEditable;
}

// A node click leaves focus on the body, so the diagram view is the body or output box.
export function isDiagramViewTarget(target: EventTarget | null) {
    return target === document.body || outputBox.contains(target as Node);
}
