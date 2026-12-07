export enum PictureColor {
    Green = "green",
    Blue = "blue",
    Pink = "pink",
    Teal = "teal",
}
// export const PictureColor = {
//     Green: "green",
//     Blue: "blue",
//     Pink: "pink",
//     Teal: "teal",
// } as const;
// export type PictureColor = (typeof PictureColor)[keyof typeof PictureColor];

function getColorFills(): Record<PictureColor, string> {
    return {
        [PictureColor.Green]: "var(--pic-green, #4f9a52)",
        [PictureColor.Blue]: "var(--pic-blue, #5b9ae3)",
        [PictureColor.Pink]: "var(--pic-pink, #f08b86)",
        [PictureColor.Teal]: "var(--pic-teal, #58a0b5)",
    };
}

function getLineColor(): string {
    return "var(--pic-line, #f2f2f2)";
}

function getPictureSize(): { width: number; height: number } {
    return { width: 400, height: 220 };
}

function getBlockSize(): { width: number; height: number } {
    return { width: 76, height: 23 };
}

// The 4 px outline of a diamond adds 2 px on each side.
function getDiamondHalfSize(): { width: number; height: number } {
    return { width: 29, height: 28 };
}

export interface BoundingBox {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export function createBlock(left: number, top: number, color: PictureColor): string {
    const blockSize = getBlockSize();
    return `<rect class="pic-block pic-${color}" x="${left}" y="${top}" width="${blockSize.width}" height="${blockSize.height}" rx="6" fill="${getColorFills()[color]}"/>`;
}

export function createDiamond(centerX: number, centerY: number, color: PictureColor): string {
    const halfSize = getDiamondHalfSize();
    const fill = getColorFills()[color];
    const points = `${centerX - halfSize.width},${centerY} ${centerX},${centerY - halfSize.height} ${centerX + halfSize.width},${centerY} ${centerX},${centerY + halfSize.height}`;
    return `<polygon class="pic-diamond pic-${color}" points="${points}" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>`;
}

// A thin white arrow with an open head. Every arrow of the mockup ends pointing down.
export function createArrow(pathData: string, endX: number, endY: number, isDashed: boolean = false): string {
    const headData = `M${endX - 4.5},${endY - 8}L${endX},${endY}L${endX + 4.5},${endY - 8}`;
    const lineAttributes = `fill="none" stroke="${getLineColor()}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
    const dashAttribute = isDashed ? ` stroke-dasharray="5 5"` : "";
    const arrowClass = isDashed ? "pic-arrow pic-dashed" : "pic-arrow";
    return `<g class="${arrowClass}"><path d="${pathData}" ${lineAttributes}${dashAttribute}/><path d="${headData}" ${lineAttributes}/></g>`;
}

export function createDownArrow(x: number, startY: number, endY: number, isDashed: boolean = false): string {
    return createArrow(`M${x},${startY}V${endY}`, x, endY, isDashed);
}

export function createCross(centerX: number, centerY: number): string {
    const pathData = `M${centerX - 14},${centerY - 20}L${centerX + 14},${centerY + 20}M${centerX + 14},${centerY - 20}L${centerX - 14},${centerY + 20}`;
    return `<g class="pic-cross pic-pink"><path d="${pathData}" fill="none" stroke="${getColorFills()[PictureColor.Pink]}" stroke-width="5" stroke-linecap="round"/></g>`;
}

// The thick white arrow between "before" and "after".
export function createBigArrow(startX: number, endX: number, centerY: number): string {
    const shaftData = `M${startX},${centerY}H${endX - 6}`;
    const headData = `M${endX - 15},${centerY - 11}L${endX},${centerY}L${endX - 15},${centerY + 11}`;
    const lineAttributes = `fill="none" stroke="${getLineColor()}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"`;
    return `<g class="pic-big-arrow"><path d="${shaftData}" ${lineAttributes}/><path d="${headData}" ${lineAttributes}/></g>`;
}

// This moves the box of the parts to the middle of the common view box.
export function createPicture(box: BoundingBox, parts: string[]): string {
    const pictureSize = getPictureSize();
    const shiftX = Math.round((pictureSize.width - (box.right - box.left)) / 2 - box.left);
    const shiftY = Math.round((pictureSize.height - (box.bottom - box.top)) / 2 - box.top);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pictureSize.width} ${pictureSize.height}"><g transform="translate(${shiftX} ${shiftY})">${parts.join("")}</g></svg>`;
}
