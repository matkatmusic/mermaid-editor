import { PictureColor, createArrow, createBigArrow, createBlock, createDiamond, createDownArrow, createPicture } from './actionMenuPictureParts.ts';

interface DecisionInsertion {
    topColor: PictureColor;
    bottomColor: PictureColor;
    hasTwoChoices: boolean;
    shiftY: number;
}

function createDecisionInsertionParts(topColor: PictureColor, bottomColor: PictureColor, y: number): string[] {
    return [
        createBlock(682, y + 88, topColor), createBlock(682, y + 199, bottomColor), createDownArrow(719, y + 114, y + 196),
        createBigArrow(756, 807, y + 150),
        createBlock(811, y + 88, topColor), createBlock(811, y + 199, bottomColor),
        createDiamond(953, y + 107, PictureColor.Green),
        createBlock(871, y + 151, PictureColor.Green),
        createArrow(`M889,${y + 99}H893Q903,${y + 99} 903,${y + 89}V${y + 56}Q903,${y + 44} 915,${y + 44}H941Q953,${y + 44} 953,${y + 56}V${y + 72}`, 953, y + 72),
        createArrow(`M925,${y + 108}H919Q909,${y + 108} 909,${y + 118}V${y + 148}`, 909, y + 148),
        createArrow(`M871,${y + 163}H859Q849,${y + 163} 849,${y + 173}V${y + 196}`, 849, y + 196),
    ];
}

// Two blocks with an arrow become a decision between the top block and the bottom block.
export function createDecisionInsertionPicture(insertion: DecisionInsertion): string {
    const { topColor, bottomColor, hasTwoChoices, shiftY: y } = insertion;
    const parts = createDecisionInsertionParts(topColor, bottomColor, y);
    if (hasTwoChoices) {
        parts.push(createBlock(962, y + 151, PictureColor.Green));
        parts.push(createArrow(`M983,${y + 108}H989Q999,${y + 108} 999,${y + 118}V${y + 148}`, 999, y + 148));
    }
    const right = hasTwoChoices ? 1040 : 984;
    return createPicture({ left: 680, top: y + 40, right, bottom: y + 225 }, parts);
}

// The selected block is at the bottom or the top; the new block comes between it and its neighbour.
export function createBlockInsertionPicture(topColor: PictureColor, bottomColor: PictureColor, shiftY: number): string {
    const y = shiftY;
    return createPicture({ left: 1503, top: y + 570, right: 1710, bottom: y + 714 }, [
        createBlock(1505, y + 574, topColor), createBlock(1505, y + 686, bottomColor), createDownArrow(1542, y + 600, y + 682),
        createBigArrow(1564, 1615, y + 639),
        createBlock(1630, y + 574, topColor), createBlock(1630, y + 630, PictureColor.Pink), createBlock(1630, y + 688, bottomColor),
        createDownArrow(1668, y + 599, y + 626), createDownArrow(1668, y + 656, y + 684),
    ]);
}

// A new selected block joins the old block, which keeps its arrow.
export function createAddLeadingStaticPicture(): string {
    return createPicture({ left: 297, top: 7, right: 560, bottom: 144 }, [
        createBlock(297, 7, PictureColor.Green), createBlock(297, 121, PictureColor.Blue), createDownArrow(335, 33, 118),
        createBigArrow(373, 424, 72),
        createBlock(414, 7, PictureColor.Green), createBlock(414, 121, PictureColor.Green), createDownArrow(451, 33, 118),
        createBlock(484, 53, PictureColor.Blue),
        createArrow("M522,79V87Q522,99 510,99H488Q476,99 476,111V118", 476, 118),
    ]);
}

// The selected block in a chain moves aside and leads to the block below it.
export function createConvertToLeadingPicture(): string {
    return createPicture({ left: 297, top: 7, right: 560, bottom: 144 }, [
        createBlock(297, 7, PictureColor.Green), createBlock(297, 64, PictureColor.Blue), createBlock(297, 121, PictureColor.Green),
        createDownArrow(335, 33, 61), createDownArrow(335, 90, 118),
        createBigArrow(373, 424, 72),
        createBlock(414, 7, PictureColor.Green), createBlock(414, 121, PictureColor.Green), createDownArrow(451, 33, 118),
        createBlock(484, 53, PictureColor.Blue),
        createArrow("M522,79V87Q522,99 510,99H488Q476,99 476,111V118", 476, 118),
    ]);
}

// The blue block gets a new arrow to a new block; the green block loses its arrow.
export function createAddStaticAfterPicture(): string {
    return createPicture({ left: 1505, top: 742, right: 1798, bottom: 821 }, [
        createBlock(1505, 742, PictureColor.Blue), createBlock(1505, 798, PictureColor.Green), createDownArrow(1542, 768, 794),
        createBigArrow(1564, 1615, 782),
        createBlock(1630, 742, PictureColor.Blue), createBlock(1630, 798, PictureColor.Pink), createDownArrow(1668, 768, 794, true),
        createBlock(1722, 798, PictureColor.Green),
    ]);
}

// A new block that is not linked to any block: it stands beside the block that stays.
export function createAddStandaloneStaticPicture(): string {
    return createPicture({ left: 1503, top: 743, right: 1710, bottom: 830 }, [
        createBlock(1505, 745, PictureColor.Green),
        createBigArrow(1564, 1615, 790),
        createBlock(1630, 745, PictureColor.Green), createBlock(1630, 805, PictureColor.Pink),
    ]);
}

// A new decision with two new choices, joined to nothing: it stands beside the block that stays.
export function createAddStandaloneDecisionPicture(): string {
    return createPicture({ left: 1505, top: 745, right: 1875, bottom: 857 }, [
        createBlock(1505, 745, PictureColor.Green),
        createBigArrow(1564, 1615, 801),
        createBlock(1630, 745, PictureColor.Green),
        createDiamond(1790, 790, PictureColor.Pink),
        createBlock(1708, 834, PictureColor.Pink), createBlock(1799, 834, PictureColor.Pink),
        createArrow("M1762,791H1756Q1746,791 1746,801V831", 1746, 831, true),
        createArrow("M1820,791H1826Q1836,791 1836,801V831", 1836, 831, true),
    ]);
}
