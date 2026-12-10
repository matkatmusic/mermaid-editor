import { missingClassDefsDialog, missingClassDefsNames } from '../../app/dom.ts';

export enum MissingClassDefsAnswer {
    Yes = 'yes',
    No = 'no',
    DoNotAskAgain = 'never',
}

function getAnswerOfReturnValue(returnValue: string) {
    if (returnValue === MissingClassDefsAnswer.Yes)
        return MissingClassDefsAnswer.Yes;
    if (returnValue === MissingClassDefsAnswer.DoNotAskAgain)
        return MissingClassDefsAnswer.DoNotAskAgain;
    return MissingClassDefsAnswer.No;
}

// Escape closes the dialog with no value: that counts as No.
export function openMissingClassDefsDialog(missingNames: string[]) {
    missingClassDefsNames.textContent = missingNames.join(', ');
    missingClassDefsDialog.returnValue = '';
    return new Promise<MissingClassDefsAnswer>((resolve) => {
        function sendAnswer() {
            resolve(getAnswerOfReturnValue(missingClassDefsDialog.returnValue));
        }
        missingClassDefsDialog.addEventListener('close', sendAnswer, { once: true });
        missingClassDefsDialog.showModal();
    });
}
