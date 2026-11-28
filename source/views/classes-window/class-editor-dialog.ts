import { classEditorCancelBtn, classEditorDialog } from '../../app/dom.ts';

function closeClassEditor() {
    classEditorDialog.close();
}

classEditorCancelBtn.addEventListener('click', closeClassEditor);
