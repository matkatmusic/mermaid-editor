import { PictureColor, createArrow, createBigArrow, createBlock, createCross, createDiamond, createDownArrow, createPicture } from './action-menu-picture-parts.ts';

// Before: a selected decision and its green choices. After: the choices leave, dashed arrows remain.
export function createRemoveChoicesPicture(): string {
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

export function createRemoveChoicePicture(): string {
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

export function createAddChoicePicture(): string {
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

export function createRemoveAndDisconnectPicture(): string {
    return createPicture({ left: 1500, top: 210, right: 1715, bottom: 356 }, [
        createBlock(1502, 214, PictureColor.Green), createBlock(1502, 270, PictureColor.Blue), createBlock(1502, 329, PictureColor.Green),
        createDownArrow(1541, 240, 266), createDownArrow(1541, 297, 325),
        createCross(1541, 282),
        createBigArrow(1588, 1639, 282),
        createBlock(1637, 214, PictureColor.Green), createBlock(1637, 329, PictureColor.Green),
    ]);
}

export function createRemoveAndDelinkPicture(): string {
    return createPicture({ left: 1500, top: 392, right: 1710, bottom: 536 }, [
        createBlock(1504, 396, PictureColor.Green), createBlock(1504, 452, PictureColor.Blue), createBlock(1504, 510, PictureColor.Green),
        createDownArrow(1542, 421, 448), createDownArrow(1542, 478, 506),
        createCross(1542, 463),
        createBigArrow(1596, 1647, 461),
        createBlock(1628, 394, PictureColor.Green), createBlock(1628, 508, PictureColor.Green),
        createDownArrow(1666, 420, 504, true),
    ]);
}
