import { classEditorCancelBtn, classEditorDialog } from '../../app/dom.ts';

function closeClassEditor() {
    classEditorDialog.close();
}

// ponytail: a class static block runs on import, so editorClassEvents.ts still binds Cancel by importing this file.
class ClassEditorCancelListener {
    static {
        classEditorCancelBtn.addEventListener('click', closeClassEditor);
    }
}
