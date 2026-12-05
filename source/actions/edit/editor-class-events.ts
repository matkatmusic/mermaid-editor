import { classEditorCreateBtn, classEditorDialog, classEditorError, classEditorFill, classEditorName, classEditorStroke, classPickerBtn, classPickerList, classesDialog, codeBox } from '../../app/dom.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
import { setEditorActionPromise } from './editor-actions.ts';
import { createClass, setNodeClass } from './class-defs.ts';
import { findClassDef } from '../../model/class-lookup.ts';
import { findClassNameProblem } from '../../model/class-name-rules.ts';
import { renderClassesDialog } from '../../views/classes-window/editor-classes-render.ts';
import '../../views/classes-window/class-editor-dialog.ts';

class ClassEditorEvents {
    private static instance = new ClassEditorEvents();
    public assignToNodeId: string | null = null;
    private constructor() {
        classPickerList.addEventListener('click', selectClassPickerRow);
        classEditorName.addEventListener('input', renderTypedNameProblem);
        classEditorCreateBtn.addEventListener('click', createClassFromEditor);
    }
    public static getInstance(): ClassEditorEvents {
        return ClassEditorEvents.instance;
    }
}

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

// Class editor dialog (create a new class, optionally assigning it to a node)
export function openClassEditor(assignToNodeId: string | null) {
    ClassEditorEvents.getInstance().assignToNodeId = assignToNodeId;
    classEditorName.value = '';
    classEditorFill.value = '#ffffff';
    classEditorStroke.value = '#000000';
    classEditorError.textContent = '';
    classEditorDialog.showModal();
}

function findNewClassNameProblem(name: string): string | null {
    if (!name)
        return 'Name is required.';
    const nameProblem = findClassNameProblem(name);
    if (nameProblem)
        return nameProblem;
    const existingClassDef = findClassDef(codeBox.value, name);
    if (existingClassDef)
        return `Class "${name}" already exists.`;
    return null;
}

async function createClassThenAssignToNode(name: string, assignToNodeId: string | null) {
    try {
        await createClass(name, classEditorFill.value, classEditorStroke.value);
        if (assignToNodeId)
            await setNodeClass(assignToNodeId, name);
    }
    finally {
        // A save failure still leaves the new class in the source, so the popup shows it.
        if (classesDialog.open)
            renderClassesDialog();
    }
}

function createClassFromEditor() {
    const name = classEditorName.value.trim();
    const nameProblem = findNewClassNameProblem(name);
    if (nameProblem) {
        classEditorError.textContent = nameProblem;
        return;
    }
    classEditorError.textContent = '';
    const assignToNodeId = ClassEditorEvents.getInstance().assignToNodeId;
    setEditorActionPromise(createClassThenAssignToNode(name, assignToNodeId));
    classEditorDialog.close();
}

function renderTypedNameProblem() {
    const name = classEditorName.value.trim();
    classEditorError.textContent = name ? findClassNameProblem(name) : null;
}
