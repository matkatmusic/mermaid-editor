import './pageShellOnLoad.ts';

/*
  eslint-disable no-restricted-syntax -- more than 100 files import these values by name
*/
export const nodeActions = document.getElementById('nodeActions')!;
export const selectedNodeBox = document.getElementById('selectedNode')!;
export const nodeInspector = document.getElementById('nodeInspector')!;
export const multiNodeInspector = document.getElementById('multiNodeInspector')!;
export const multiNodeIdList = document.getElementById('multiNodeIdList') as HTMLTextAreaElement;
export const multiNodeActions = document.getElementById('multiNodeActions')!;
export const multiNodeLevelSelect = document.getElementById('multiNodeLevelSelect') as HTMLSelectElement;
export const multiDecisionShapeRow = document.getElementById('multiDecisionShapeRow')!;
export const multiDecisionShapeSwitch = document.getElementById('multiDecisionShapeSwitch') as HTMLInputElement;
export const multiNodeAlignRow = document.getElementById('multiNodeAlignRow')!;
export const multiNodeClassRow = document.getElementById('multiNodeClassRow')!;
export const multiClassPickerBtn = document.getElementById('multiClassPickerBtn') as HTMLButtonElement;
export const multiClassPickerSwatch = document.getElementById('multiClassPickerSwatch')!;
export const multiClassPickerLabel = document.getElementById('multiClassPickerLabel')!;
export const multiClassPickerList = document.getElementById('multiClassPickerList')!;
export const multiNodeButtons = document.getElementById('multiNodeButtons')!;
// export const multiSwapBtn = document.getElementById('multiSwapBtn') as HTMLButtonElement;
// export const multiLinkBtn = document.getElementById('multiLinkBtn') as HTMLButtonElement;
// export const multiDetachBtn = document.getElementById('multiDetachBtn') as HTMLButtonElement;
// export const multiMergeBtn = document.getElementById('multiMergeBtn') as HTMLButtonElement;
export const nodeInspectorTitle = document.getElementById('nodeInspectorTitle')!;
export const nodeTextInput = document.getElementById('nodeTextInput') as HTMLTextAreaElement;
// Retired: the free-form Node Identifier box is replaced by the Node Name box.
// export const nodeIdInput = document.getElementById('nodeIdInput') as HTMLInputElement;
// export const nodeIdError = document.getElementById('nodeIdError')!;
export const nodeKindStaticBox = document.getElementById('nodeKindStatic') as HTMLInputElement;
export const nodeKindQuestionBox = document.getElementById('nodeKindQuestion') as HTMLInputElement;
export const nodeKindChoiceBox = document.getElementById('nodeKindChoice') as HTMLInputElement;
export const decisionShapeRow = document.getElementById('decisionShapeRow') as HTMLLabelElement;
export const decisionShapeSwitch = document.getElementById('decisionShapeSwitch') as HTMLInputElement;
export const nodeParentLabel = document.getElementById('nodeParentLabel')!;
export const nodeNameInput = document.getElementById('nodeNameInput') as HTMLInputElement;
export const nodeNameCheck = document.getElementById('nodeNameCheck')!;
export const nodeCopyIdBtn = document.getElementById('nodeCopyIdBtn') as HTMLButtonElement;
export const multiCopyIdsBtn = document.getElementById('multiCopyIdsBtn') as HTMLButtonElement;
export const inspectorNotice = document.getElementById('inspectorNotice')!;
export const nodeNotesRow =document.getElementById('nodeNotesRow')!;
export const nodeNotesInput = document.getElementById('nodeNotesInput') as HTMLTextAreaElement;
// Retired: replaced by the Class picker below (see class-defs.ts).
// export const nodeTypeRow = document.getElementById('nodeTypeRow')!;
// export const nodeTypeInput = document.getElementById('nodeTypeInput') as HTMLInputElement;
// export const nodeTypeColorRow = document.getElementById('nodeTypeColorRow')!;
// export const nodeTypeColorInput = document.getElementById('nodeTypeColorInput') as HTMLInputElement;
export const nodeClassRow = document.getElementById('nodeClassRow')!;
export const nodeKindRow = document.getElementById('nodeKindRow')!;
export const nodeAlignRow = document.getElementById('nodeAlignRow')!;
export const nodeLevelRow = document.getElementById('nodeLevelRow')!;
export const nodeLevelSelect = document.getElementById('nodeLevelSelect') as HTMLSelectElement;
export const classPickerBtn = document.getElementById('classPickerBtn') as HTMLButtonElement;
export const classPickerSwatch = document.getElementById('classPickerSwatch')!;
export const classPickerLabel = document.getElementById('classPickerLabel')!;
export const classPickerList = document.getElementById('classPickerList')!;
export const classEditorDialog = document.getElementById('classEditorDialog') as HTMLDialogElement;
export const classEditorName = document.getElementById('classEditorName') as HTMLInputElement;
export const classEditorFill = document.getElementById('classEditorFill') as HTMLInputElement;
export const classEditorStroke = document.getElementById('classEditorStroke') as HTMLInputElement;
export const classEditorError = document.getElementById('classEditorError')!;
export const classEditorCancelBtn = document.getElementById('classEditorCancelBtn')!;
export const classEditorCreateBtn = document.getElementById('classEditorCreateBtn')!;
export const classesMenuBtn = document.getElementById('classesMenuBtn')!;
export const classesDialog = document.getElementById('classesDialog') as HTMLDialogElement;
export const classesList = document.getElementById('classesList')!;
export const classesError = document.getElementById('classesError')!;
export const classesNewBtn = document.getElementById('classesNewBtn')!;
export const classesCloseBtn = document.getElementById('classesCloseBtn')!;
export const walkBackBtn = document.getElementById('walkBackBtn') as HTMLButtonElement;
export const walkBackDialog = document.getElementById('walkBackDialog') as HTMLDialogElement;
export const walkBackChoices = document.getElementById('walkBackChoices')!;
export const walkBackCancelBtn = document.getElementById('walkBackCancelBtn')!;
export const nodeInspectorDismissBtn = document.getElementById('nodeInspectorDismissBtn')!;
export const destinationRow = document.getElementById('destinationRow')!;
export const destinationSelect = document.getElementById('destinationSelect') as HTMLSelectElement;
export const destinationInput = document.getElementById('destinationInput') as HTMLInputElement;
export const destinationList = document.getElementById('destinationList')!;
export const nodeInspectorActions = document.getElementById('nodeInspectorActions')!;
export const nodeInspectorControls = document.getElementById('nodeInspectorControls')!;
export const nodeInspectorRemovalPreview = document.getElementById('nodeInspectorRemovalPreview')!;
/*
  eslint-enable no-restricted-syntax
*/
