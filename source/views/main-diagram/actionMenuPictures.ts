// The right-click menu action pictures: before, a white arrow, after.

import { PictureColor } from './actionMenuPictureParts.ts';
import {
    createAddStandaloneDecisionPicture, createAddStandaloneStaticPicture, createAddLeadingStaticPicture, createAddStaticAfterPicture, createConvertToLeadingPicture,
    createBlockInsertionPicture, createDecisionInsertionPicture,
} from './actionMenuPicturesInsert.ts';
import {
    createAddChoicePicture, createRemoveAndDelinkPicture, createRemoveAndDisconnectPicture, createRemoveChoicePicture, createRemoveChoicesPicture,
} from './actionMenuPicturesRemove.ts';
// import { createDetachPicture, createLinkPicture, createMergePicture, createSwapPicture } from './actionMenuPicturesRearrange.ts';
import { createLinkPicture, createMergePicture, createSwapPicture } from './actionMenuPicturesRearrange.ts';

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
        // "detach-node": createDetachPicture(),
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
        "convert-to-leading-static": createConvertToLeadingPicture(),
    };
}

export function getActionMenuPictures(): Record<string, string> {
    return { ...getInsertionPictures(), ...getRemovalPictures(), ...getRearrangePictures(), ...getStandalonePictures() };
}
