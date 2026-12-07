// One unit is one screen px: 1 px outlines lie on half units, 2 px outlines on whole units.
function getSelectedTopBlock(): string {
    return '<rect class="selected" x="2" y="2" width="13" height="9" rx="2"/><rect x="2.5" y="29.5" width="12" height="9" rx="2"/>';
}

function getSelectedBottomBlock(): string {
    return '<rect x="2.5" y="2.5" width="12" height="9" rx="2"/><rect class="selected" x="2" y="29" width="13" height="10" rx="2"/>';
}

function getCrossedArrow(): string {
    return '<path class="removed" d="M8.5 13.5V26.5M6.5 24.5l2 2 2-2"/><path class="cross" d="M5.5 17.5l6 6M11.5 17.5l-6 6"/>';
}

// const PLUS = '<path class="plus" d="M17.5 20.5h6M20.5 17.5v6"/>';
// The plus keeps the same distance from the cross and from the line of the left choice.
function getPlus(): string {
    return '<path class="plus" d="M15.5 20.5h6M18.5 17.5v6"/>';
}

function getNewStaticBlock(): string {
    return '<path class="new" d="M17.5 6.5H36.5V12.5M34.5 10.5l2 2 2-2"/><rect class="new" x="29.5" y="15.5" width="14" height="9" rx="2"/>';
}

function getReturnFromStaticBlock(): string {
    return '<path class="new" d="M36.5 26.5V34.5H18.5M20.5 32.5l-2 2 2 2"/>';
}

function getDecisionAfterTopBlock(): string {
    return '<path class="new" d="M17.5 6.5H35.5V9.5"/><path class="decision new" d="M35.5 10.5l7 6-7 6-7-6z"/>';
}

function getNewChoices(): string {
    return `${getDecisionAfterTopBlock()}<path class="new" d="M28.5 16.5H25.5V24.5M42.5 16.5H43.5V24.5"/><rect class="new" x="21.5" y="25.5" width="8" height="6" rx="1.5"/><rect class="new" x="39.5" y="25.5" width="8" height="6" rx="1.5"/>`;
}

function getNewLeadingChoice(): string {
    return `${getDecisionAfterTopBlock()}<path class="new" d="M28.5 16.5H25.5V23.5"/><rect class="new" x="21.5" y="24.5" width="8" height="7" rx="1.5"/>`;
}

function getReturnPathFromChoice(): string {
    return 'M25.5 33V34.5H18.5M20.5 32.5l-2 2 2 2';
}

// The old destination hangs on the new choice.
function getOldDestinationAfterChoice(): string {
    return `<path class="joined new" d="${getReturnPathFromChoice()}"/>`;
}

function getReturnFromLeadingChoice(): string {
    return `<path class="new" d="${getReturnPathFromChoice()}"/>`;
}

export function getInsertActionIcons(): Record<string, string> {
    return {
        'add-static-after': `${getSelectedTopBlock()}${getCrossedArrow()}${getPlus()}${getNewStaticBlock()}`,
        'insert-static-after': `${getSelectedTopBlock()}${getCrossedArrow()}${getPlus()}${getNewStaticBlock()}${getReturnFromStaticBlock()}`,
        'insert-static-before': `${getSelectedBottomBlock()}${getCrossedArrow()}${getPlus()}${getNewStaticBlock()}${getReturnFromStaticBlock()}`,
        'add-decision-after': `${getSelectedTopBlock()}${getCrossedArrow()}${getPlus()}${getNewChoices()}`,
        'insert-decision-after': `${getSelectedTopBlock()}${getCrossedArrow()}${getPlus()}${getNewChoices()}${getOldDestinationAfterChoice()}`,
        'insert-decision-before': `${getSelectedBottomBlock()}${getCrossedArrow()}${getPlus()}${getNewLeadingChoice()}${getReturnFromLeadingChoice()}`,
    };
}
