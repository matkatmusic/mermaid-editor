// The right-click menu action pictures: before, a white arrow, after.

import { PictureColor } from './action-menu-picture-parts.ts';
import {
    createAddStandaloneDecisionPicture, createAddStandaloneStaticPicture, createAddLeadingStaticPicture, createAddStaticAfterPicture,
    createBlockInsertionPicture, createDecisionInsertionPicture,
} from './action-menu-pictures-insert.ts';
import {
    createAddChoicePicture, createRemoveAndDelinkPicture, createRemoveAndDisconnectPicture, createRemoveChoicePicture, createRemoveChoicesPicture,
} from './action-menu-pictures-remove.ts';
import { createDetachPicture, createLinkPicture, createMergePicture, createSwapPicture } from './action-menu-pictures-rearrange.ts';

function getInsertionPictures(): Record<string, string> {
    return {
        "insert-decision-before-two-choices": createDecisionInsertionPicture({ topColor: PictureColor.Green, bottomColor: PictureColor.Blue, hasTwoChoices: true, shiftY: 0 }),
        "insert-decision-before": createDecisionInsertionPicture({ topColor: PictureColor.Green, bottomColor: PictureColor.Blue, hasTwoChoices: false, shiftY: 253 }),
        "insert-decision-after": createDecisionInsertionPicture({ topColor: PictureColor.Blue, bottomColor: PictureColor.Green, hasTwoChoices: true, shiftY: 500 }),
        "insert-static-before": createBlockInsertionPicture(PictureColor.Green, PictureColor.Blue, 0),
        "insert-static-after": createBlockInsertionPicture(PictureColor.Blue, PictureColor.Green, 170),
    };
}

function getRemovalPictures(): Record<string, string> {
    return {
        "add-choice": createAddChoicePicture(),
        "remove-choice": createRemoveChoicePicture(),
        "remove-choices": createRemoveChoicesPicture(),
        "remove-disconnect-child": createRemoveAndDisconnectPicture(),
        "remove": createRemoveAndDelinkPicture(),
    };
}

function getRearrangePictures(): Record<string, string> {
    return {
        "swap-nodes": createSwapPicture(),
        "detach-node": createDetachPicture(),
        "merge-node": createMergePicture(),
        "link-nodes": createLinkPicture(),
    };
}

function getStandalonePictures(): Record<string, string> {
    return {
        "add-static-after": createAddStaticAfterPicture(),
        "add-standalone-decision": createAddStandaloneDecisionPicture(),
        "add-standalone-static": createAddStandaloneStaticPicture(),
        "add-leading-static": createAddLeadingStaticPicture(),
    };
}

export function getActionMenuPictures(): Record<string, string> {
    return { ...getInsertionPictures(), ...getRemovalPictures(), ...getRearrangePictures(), ...getStandalonePictures() };
}
