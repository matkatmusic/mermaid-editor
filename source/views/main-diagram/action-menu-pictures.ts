// The 17 pictures of the right-click menu actions, drawn after the user's mockup (context-menu-mockup.png).
// Each picture: before, a thick white arrow to the right, after. Rounded bars are blocks, diamonds are decisions.
// Green: a block that stays. Blue: the selected block. Pink: a new or swapped block, or a cross on a removed block.
// A dashed arrow is an arrow that the action makes. The page can change each color with a CSS variable or a class.

// An object in place of an enum: tsconfig.json turns on erasableSyntaxOnly.
const PictureColor = {
    Green: "green",
    Blue: "blue",
    Pink: "pink",
    Teal: "teal",
} as const;
type PictureColor = (typeof PictureColor)[keyof typeof PictureColor];

const COLOR_FILLS: Record<PictureColor, string> = {
    [PictureColor.Green]: "var(--pic-green, #4f9a52)",
    [PictureColor.Blue]: "var(--pic-blue, #5b9ae3)",
    [PictureColor.Pink]: "var(--pic-pink, #f08b86)",
    [PictureColor.Teal]: "var(--pic-teal, #58a0b5)",
};
const LINE_COLOR = "var(--pic-line, #f2f2f2)";

const PICTURE_WIDTH = 400;
const PICTURE_HEIGHT = 220;
const BLOCK_WIDTH = 76;
const BLOCK_HEIGHT = 23;
// The 4 px outline of a diamond adds 2 px on each side.
const DIAMOND_HALF_WIDTH = 29;
const DIAMOND_HALF_HEIGHT = 28;

interface BoundingBox {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

function createBlock(left: number, top: number, color: PictureColor): string {
    return `<rect class="pic-block pic-${color}" x="${left}" y="${top}" width="${BLOCK_WIDTH}" height="${BLOCK_HEIGHT}" rx="6" fill="${COLOR_FILLS[color]}"/>`;
}

function createDiamond(centerX: number, centerY: number, color: PictureColor): string {
    const points = `${centerX - DIAMOND_HALF_WIDTH},${centerY} ${centerX},${centerY - DIAMOND_HALF_HEIGHT} ${centerX + DIAMOND_HALF_WIDTH},${centerY} ${centerX},${centerY + DIAMOND_HALF_HEIGHT}`;
    return `<polygon class="pic-diamond pic-${color}" points="${points}" fill="${COLOR_FILLS[color]}" stroke="${COLOR_FILLS[color]}" stroke-width="4" stroke-linejoin="round"/>`;
}

// A thin white arrow with an open head. Every arrow of the mockup ends pointing down.
function createArrow(pathData: string, endX: number, endY: number, isDashed: boolean = false): string {
    const headData = `M${endX - 4.5},${endY - 8}L${endX},${endY}L${endX + 4.5},${endY - 8}`;
    const lineAttributes = `fill="none" stroke="${LINE_COLOR}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
    const dashAttribute = isDashed ? ` stroke-dasharray="5 5"` : "";
    const arrowClass = isDashed ? "pic-arrow pic-dashed" : "pic-arrow";
    return `<g class="${arrowClass}"><path d="${pathData}" ${lineAttributes}${dashAttribute}/><path d="${headData}" ${lineAttributes}/></g>`;
}

function createDownArrow(x: number, startY: number, endY: number, isDashed: boolean = false): string {
    return createArrow(`M${x},${startY}V${endY}`, x, endY, isDashed);
}

function createCross(centerX: number, centerY: number): string {
    const pathData = `M${centerX - 14},${centerY - 20}L${centerX + 14},${centerY + 20}M${centerX + 14},${centerY - 20}L${centerX - 14},${centerY + 20}`;
    return `<g class="pic-cross pic-pink"><path d="${pathData}" fill="none" stroke="${COLOR_FILLS[PictureColor.Pink]}" stroke-width="5" stroke-linecap="round"/></g>`;
}

// The thick white arrow between "before" and "after".
function createBigArrow(startX: number, endX: number, centerY: number): string {
    const shaftData = `M${startX},${centerY}H${endX - 6}`;
    const headData = `M${endX - 15},${centerY - 11}L${endX},${centerY}L${endX - 15},${centerY + 11}`;
    const lineAttributes = `fill="none" stroke="${LINE_COLOR}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"`;
    return `<g class="pic-big-arrow"><path d="${shaftData}" ${lineAttributes}/><path d="${headData}" ${lineAttributes}/></g>`;
}

// The parts use the coordinates of the mockup; this moves the box of the parts to the middle of the common view box.
function createPicture(box: BoundingBox, parts: string[]): string {
    const shiftX = Math.round((PICTURE_WIDTH - (box.right - box.left)) / 2 - box.left);
    const shiftY = Math.round((PICTURE_HEIGHT - (box.bottom - box.top)) / 2 - box.top);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PICTURE_WIDTH} ${PICTURE_HEIGHT}"><g transform="translate(${shiftX} ${shiftY})">${parts.join("")}</g></svg>`;
}

interface DecisionInsertion {
    topColor: PictureColor;
    bottomColor: PictureColor;
    hasTwoChoices: boolean;
    shiftY: number;
}

// Before: two blocks with an arrow. After: the top block leads to a new decision whose choice leads to the bottom block.
function createDecisionInsertionPicture(insertion: DecisionInsertion): string {
    const { topColor, bottomColor, hasTwoChoices, shiftY: y } = insertion;
    const parts = [
        createBlock(682, y + 88, topColor), createBlock(682, y + 199, bottomColor), createDownArrow(719, y + 114, y + 196),
        createBigArrow(756, 807, y + 150),
        createBlock(811, y + 88, topColor), createBlock(811, y + 199, bottomColor),
        createDiamond(953, y + 107, PictureColor.Green),
        createBlock(871, y + 151, PictureColor.Green),
        createArrow(`M889,${y + 99}H893Q903,${y + 99} 903,${y + 89}V${y + 56}Q903,${y + 44} 915,${y + 44}H941Q953,${y + 44} 953,${y + 56}V${y + 72}`, 953, y + 72),
        createArrow(`M925,${y + 108}H919Q909,${y + 108} 909,${y + 118}V${y + 148}`, 909, y + 148),
        createArrow(`M871,${y + 163}H859Q849,${y + 163} 849,${y + 173}V${y + 196}`, 849, y + 196),
    ];
    if (hasTwoChoices) {
        parts.push(createBlock(962, y + 151, PictureColor.Green));
        parts.push(createArrow(`M983,${y + 108}H989Q999,${y + 108} 999,${y + 118}V${y + 148}`, 999, y + 148));
    }
    const right = hasTwoChoices ? 1040 : 984;
    return createPicture({ left: 680, top: y + 40, right, bottom: y + 225 }, parts);
}

// Before: one green block and the selected decision with its choices. The green choices leave; dashed arrows go on from them.
function createRemoveChoicesPicture(): string {
    return createPicture({ left: 735, top: 752, right: 1088, bottom: 892 }, [
        createDiamond(822, 785, PictureColor.Blue),
        createBlock(739, 829, PictureColor.Green), createBlock(831, 829, PictureColor.Green),
        createArrow("M792,786H787Q777,786 777,796V817", 777, 817),
        createArrow("M852,786H858Q868,786 868,796V817", 868, 817),
        createCross(777, 841), createCross(868, 841),
        createDownArrow(777, 858, 886), createDownArrow(868, 858, 886),
        createBigArrow(922, 973, 838),
        createDiamond(1028, 785, PictureColor.Blue),
        createDownArrow(983, 859, 887, true), createDownArrow(1074, 859, 887, true),
    ]);
}

function createRemoveChoicePicture(): string {
    return createPicture({ left: 748, top: 903, right: 1068, bottom: 1058 }, [
        createDiamond(819, 933, PictureColor.Green),
        createBlock(751, 1027, PictureColor.Green), createBlock(835, 1027, PictureColor.Blue),
        createArrow("M789,934H768Q757,934 757,945V985Q757,997 769,997H776Q788,997 788,1009V1021", 788, 1021),
        createArrow("M850,934H861Q872,934 872,945V1022", 872, 1022),
        createCross(873, 1038),
        createBigArrow(902, 953, 975),
        createDiamond(1033, 933, PictureColor.Green),
        createBlock(965, 1027, PictureColor.Green),
        createArrow("M1003,934H984Q971,934 971,945V985Q971,997 983,997H990Q1002,997 1002,1009V1021", 1002, 1021),
    ]);
}

function createAddChoicePicture(): string {
    return createPicture({ left: 735, top: 1092, right: 1075, bottom: 1246 }, [
        createDiamond(798, 1124, PictureColor.Teal),
        createBlock(751, 1219, PictureColor.Green),
        createArrow("M768,1125H749Q737,1125 737,1137V1176Q737,1188 749,1188H776Q788,1188 788,1200V1215", 788, 1215),
        createBigArrow(822, 873, 1172),
        createDiamond(953, 1124, PictureColor.Teal),
        createBlock(905, 1219, PictureColor.Green),
        createArrow("M922,1125H903Q891,1125 891,1137V1176Q891,1188 903,1188H930Q942,1188 942,1200V1215", 942, 1215),
        createArrow("M984,1125H1022Q1035,1125 1035,1138V1210", 1035, 1210, true),
        createBlock(997, 1217, PictureColor.Pink),
    ]);
}

function createSwapPicture(): string {
    return createPicture({ left: 1496, top: 63, right: 1679, bottom: 157 }, [
        createBlock(1496, 63, PictureColor.Pink), createBlock(1496, 134, PictureColor.Green), createDownArrow(1534, 89, 131),
        createBigArrow(1560, 1611, 112),
        createBlock(1603, 63, PictureColor.Green), createBlock(1603, 134, PictureColor.Pink), createDownArrow(1641, 89, 131),
    ]);
}

function createRemoveAndDisconnectPicture(): string {
    return createPicture({ left: 1500, top: 210, right: 1715, bottom: 356 }, [
        createBlock(1502, 214, PictureColor.Green), createBlock(1502, 270, PictureColor.Blue), createBlock(1502, 329, PictureColor.Green),
        createDownArrow(1541, 240, 266), createDownArrow(1541, 297, 325),
        createCross(1541, 282),
        createBigArrow(1588, 1639, 282),
        createBlock(1637, 214, PictureColor.Green), createBlock(1637, 329, PictureColor.Green),
    ]);
}

function createRemoveAndDelinkPicture(): string {
    return createPicture({ left: 1500, top: 392, right: 1710, bottom: 536 }, [
        createBlock(1504, 396, PictureColor.Green), createBlock(1504, 452, PictureColor.Blue), createBlock(1504, 510, PictureColor.Green),
        createDownArrow(1542, 421, 448), createDownArrow(1542, 478, 506),
        createCross(1542, 463),
        createBigArrow(1596, 1647, 461),
        createBlock(1628, 394, PictureColor.Green), createBlock(1628, 508, PictureColor.Green),
        createDownArrow(1666, 420, 504, true),
    ]);
}

// The selected block is at the bottom or the top; the new block comes between it and its neighbour.
function createBlockInsertionPicture(topColor: PictureColor, bottomColor: PictureColor, shiftY: number): string {
    const y = shiftY;
    return createPicture({ left: 1503, top: y + 570, right: 1710, bottom: y + 714 }, [
        createBlock(1505, y + 574, topColor), createBlock(1505, y + 686, bottomColor), createDownArrow(1542, y + 600, y + 682),
        createBigArrow(1564, 1615, y + 639),
        createBlock(1630, y + 574, topColor), createBlock(1630, y + 630, PictureColor.Pink), createBlock(1630, y + 688, bottomColor),
        createDownArrow(1668, y + 599, y + 626), createDownArrow(1668, y + 656, y + 684),
    ]);
}

// After: the old block keeps its arrow, and a new selected block at the right joins it. Coordinates of the task 198 mockup.
function createAddLeadingStaticPicture(): string {
    return createPicture({ left: 297, top: 7, right: 560, bottom: 144 }, [
        createBlock(297, 7, PictureColor.Green), createBlock(297, 121, PictureColor.Blue), createDownArrow(335, 33, 118),
        createBigArrow(373, 424, 72),
        createBlock(414, 7, PictureColor.Green), createBlock(414, 121, PictureColor.Green), createDownArrow(451, 33, 118),
        createBlock(484, 53, PictureColor.Blue),
        createArrow("M522,79V87Q522,99 510,99H488Q476,99 476,111V118", 476, 118),
    ]);
}

function createDetachPicture(): string {
    return createPicture({ left: 1503, top: 920, right: 1770, bottom: 1062 }, [
        createBlock(1505, 922, PictureColor.Green), createBlock(1505, 978, PictureColor.Blue), createBlock(1505, 1036, PictureColor.Green),
        createDownArrow(1542, 948, 974), createDownArrow(1542, 1004, 1032),
        createBigArrow(1593, 1645, 985),
        createBlock(1622, 922, PictureColor.Green), createBlock(1622, 1036, PictureColor.Green), createDownArrow(1659, 948, 1032),
        createBlock(1692, 968, PictureColor.Blue),
        createArrow("M1731,994V1004Q1731,1013 1721,1013H1696Q1685,1013 1685,1024V1032", 1685, 1032),
    ]);
}

function createMergePicture(): string {
    return createPicture({ left: 1455, top: 1100, right: 1697, bottom: 1246 }, [
        createBlock(1507, 1104, PictureColor.Green), createBlock(1457, 1152, PictureColor.Blue), createBlock(1507, 1219, PictureColor.Green),
        createDownArrow(1545, 1130, 1214),
        createArrow("M1498,1178V1186Q1498,1197 1509,1197H1517Q1527,1197 1527,1207V1214", 1527, 1214),
        createBigArrow(1557, 1608, 1170),
        createBlock(1618, 1104, PictureColor.Green), createBlock(1618, 1160, PictureColor.Blue), createBlock(1618, 1219, PictureColor.Green),
        createDownArrow(1656, 1130, 1156), createDownArrow(1656, 1187, 1215),
    ]);
}

// Two selected blocks get a new arrow between them.
function createLinkPicture(): string {
    return createPicture({ left: 1503, top: 570, right: 1710, bottom: 714 }, [
        createBlock(1505, 574, PictureColor.Blue), createBlock(1505, 686, PictureColor.Blue),
        createBigArrow(1564, 1615, 639),
        createBlock(1630, 574, PictureColor.Blue), createBlock(1630, 686, PictureColor.Blue),
        createDownArrow(1668, 600, 682, true),
    ]);
}

// Before: the blue block leads to the green block. After: the blue block leads by a new arrow to a new block; the green block has no arrow.
function createAddStaticAfterPicture(): string {
    return createPicture({ left: 1505, top: 742, right: 1798, bottom: 821 }, [
        createBlock(1505, 742, PictureColor.Blue), createBlock(1505, 798, PictureColor.Green), createDownArrow(1542, 768, 794),
        createBigArrow(1564, 1615, 782),
        createBlock(1630, 742, PictureColor.Blue), createBlock(1630, 798, PictureColor.Pink), createDownArrow(1668, 768, 794, true),
        createBlock(1722, 798, PictureColor.Green),
    ]);
}

// A new block that is not linked to any block: it stands beside the block that stays.
function createAddStandaloneStaticPicture(): string {
    return createPicture({ left: 1503, top: 743, right: 1710, bottom: 830 }, [
        createBlock(1505, 745, PictureColor.Green),
        createBigArrow(1564, 1615, 790),
        createBlock(1630, 745, PictureColor.Green), createBlock(1630, 805, PictureColor.Pink),
    ]);
}

// A new decision with two new choices, joined to nothing: it stands beside the block that stays.
function createAddStandaloneDecisionPicture(): string {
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

export const ACTION_MENU_PICTURES: Record<string, string> = {
    "insert-decision-before-two-choices": createDecisionInsertionPicture({ topColor: PictureColor.Green, bottomColor: PictureColor.Blue, hasTwoChoices: true, shiftY: 0 }),
    "insert-decision-before": createDecisionInsertionPicture({ topColor: PictureColor.Green, bottomColor: PictureColor.Blue, hasTwoChoices: false, shiftY: 253 }),
    "insert-decision-after": createDecisionInsertionPicture({ topColor: PictureColor.Blue, bottomColor: PictureColor.Green, hasTwoChoices: true, shiftY: 500 }),
    "insert-static-before": createBlockInsertionPicture(PictureColor.Green, PictureColor.Blue, 0),
    "insert-static-after": createBlockInsertionPicture(PictureColor.Blue, PictureColor.Green, 170),
    "add-choice": createAddChoicePicture(),
    "remove-choice": createRemoveChoicePicture(),
    "remove-choices": createRemoveChoicesPicture(),
    "remove-disconnect-child": createRemoveAndDisconnectPicture(),
    "remove": createRemoveAndDelinkPicture(),
    "swap-nodes": createSwapPicture(),
    "detach-node": createDetachPicture(),
    "merge-node": createMergePicture(),
    "link-nodes": createLinkPicture(),
    "add-static-after": createAddStaticAfterPicture(),
    "add-standalone-decision": createAddStandaloneDecisionPicture(),
    "add-standalone-static": createAddStandaloneStaticPicture(),
    "add-leading-static": createAddLeadingStaticPicture(),
};
