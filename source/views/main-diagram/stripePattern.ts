import type { Rgb } from '../../model/nodeLevel.ts';

// The background color, then the stripe color: #fde8e8 and #f4b4b4.
export function getUnclassedStripeColors(): Rgb[] {
    return [[253, 232, 232], [244, 180, 180]];
}

// Adds the pattern once and returns the fill value that paints with it.
export function addStripePattern(svg: SVGSVGElement, patternId: string, [backgroundColor, stripeColor]: string[]) {
    let defs = svg.querySelector('defs');
    if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        svg.insertBefore(defs, svg.firstChild);
    }
    const existingPattern = defs.querySelector('#' + patternId);
    if (!existingPattern)
        defs.insertAdjacentHTML('beforeend', `<pattern id="${patternId}" width="16" height="16" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${backgroundColor}"/><rect width="8" height="16" fill="${stripeColor}"/></pattern>`);
    return `url(#${patternId})`;
}
