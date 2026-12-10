import { PictureColor, createArrow, createBigArrow, createBlock, createDownArrow, createPicture } from './actionMenuPictureParts.ts';

export function createSwapPicture(): string {
    return createPicture({ left: 1496, top: 63, right: 1679, bottom: 157 }, [
        createBlock(1496, 63, PictureColor.Pink), createBlock(1496, 134, PictureColor.Green), createDownArrow(1534, 89, 131),
        createBigArrow(1560, 1611, 112),
        createBlock(1603, 63, PictureColor.Green), createBlock(1603, 134, PictureColor.Pink), createDownArrow(1641, 89, 131),
    ]);
}

// export function createDetachPicture(): string {
//     return createPicture({ left: 1503, top: 920, right: 1770, bottom: 1062 }, [
//         createBlock(1505, 922, PictureColor.Green), createBlock(1505, 978, PictureColor.Blue), createBlock(1505, 1036, PictureColor.Green),
//         createDownArrow(1542, 948, 974), createDownArrow(1542, 1004, 1032),
//         createBigArrow(1593, 1645, 985),
//         createBlock(1622, 922, PictureColor.Green), createBlock(1622, 1036, PictureColor.Green), createDownArrow(1659, 948, 1032),
//         createBlock(1692, 968, PictureColor.Blue),
//         createArrow("M1731,994V1004Q1731,1013 1721,1013H1696Q1685,1013 1685,1024V1032", 1685, 1032),
//     ]);
// }

export function createMergePicture(): string {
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
export function createLinkPicture(): string {
    return createPicture({ left: 1503, top: 570, right: 1710, bottom: 714 }, [
        createBlock(1505, 574, PictureColor.Blue), createBlock(1505, 686, PictureColor.Blue),
        createBigArrow(1564, 1615, 639),
        createBlock(1630, 574, PictureColor.Blue), createBlock(1630, 686, PictureColor.Blue),
        createDownArrow(1668, 600, 682, true),
    ]);
}
