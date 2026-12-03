import { classEditorCreateBtn, classEditorDialog, classEditorError, classEditorFill, classEditorName, classEditorStroke, classPickerBtn, classPickerList, classesDialog, codeBox } from '../../app/dom.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
import { setEditorActionPromise } from './editor-actions.ts';
import { createClass, setNodeClass } from './class-defs.ts';
import { findClassDef } from '../../model/class-lines.ts';
import { findClassNameProblem } from '../../model/class-name-rules.ts';
import { renderClassesDialog } from '../../views/classes-window/editor-classes-render.ts';
import '../../views/classes-window/class-editor-dialog.ts';

// Class picker (node inspector "Class" row)
function selectClassPickerRow(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button.class-picker-row');
  if (!button)
    return;
  const nodeId = classPickerBtn.dataset.nodeId!;
  classPickerList.hidden = true;
  if (button.dataset.className)
    setEditorActionPromise(setNodeClass(nodeId, button.dataset.className));
  else if (button.dataset.classNone !== undefined)
    setEditorActionPromise(setNodeClass(nodeId, null));
  else if (button.dataset.classNew !== undefined)
    openClassEditor(nodeId);
}
classPickerList.addEventListener('click', selectClassPickerRow);

// Class editor dialog (create a new class, optionally assigning it to a node)
let classEditorAssignNodeId: string | null = null;

export function openClassEditor(assignToNodeId: string | null) {
  classEditorAssignNodeId = assignToNodeId;
  classEditorName.value = '';
  classEditorFill.value = '#ffffff';
  classEditorStroke.value = '#000000';
  classEditorError.textContent = '';
  classEditorDialog.showModal();
}

function createClassFromEditor() {
  const name = classEditorName.value.trim();
  if (!name) {
    classEditorError.textContent = 'Name is required.';
    return;
  }
  const nameProblem = findClassNameProblem(name);
  if (nameProblem) {
    classEditorError.textContent = nameProblem;
    return;
  }
  const existingClassDef = findClassDef(codeBox.value, name);
  if (existingClassDef) {
    classEditorError.textContent = `Class "${name}" already exists.`;
    return;
  }
  classEditorError.textContent = '';
  const assignToNodeId = classEditorAssignNodeId;
  setEditorActionPromise((async () => {
    try {
      await createClass(name, classEditorFill.value, classEditorStroke.value);
      if (assignToNodeId)
        await setNodeClass(assignToNodeId, name);
    }
    finally {
      // A save failure (a new document has no file) still leaves the new class in the source, so the popup must show it.
      if (classesDialog.open)
        renderClassesDialog();
    }
  })());
  classEditorDialog.close();
}

function showTypedNameProblem() {
  const name = classEditorName.value.trim();
  classEditorError.textContent = name ? findClassNameProblem(name) : null;
}

classEditorName.addEventListener('input', showTypedNameProblem);
classEditorCreateBtn.addEventListener('click', createClassFromEditor);
