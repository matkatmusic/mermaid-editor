import { outputBox } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';

export function applySvgZoomKeepingCenter(svg: SVGSVGElement, scale: number, preserveViewportCenter: boolean) {
    const oldSize = readSvgSize(svg);
    const center = measureViewportCenter(svg);
    const newSize = setSvgSizeFromZoom(svg, scale);
    if (preserveViewportCenter)
        moveScrollToKeepViewportCenter(center, oldSize, newSize);
}

interface SvgSize {
    width: number;
    height: number;
}

interface ViewportCenter {
    centerX: number;
    centerY: number;
    svgOffsetX: number;
}

function readSvgSize(svg: SVGSVGElement): SvgSize {
    const width = Number.parseFloat(svg.style.width);
    const height = Number.parseFloat(svg.style.height);
    return { width, height };
}

function measureViewportCenter(svg: SVGSVGElement): ViewportCenter {
    const centerX = outputBox.scrollLeft + outputBox.clientWidth / 2;
    const svgOffsetX = outputBox.scrollLeft + svg.getBoundingClientRect().left - outputBox.getBoundingClientRect().left;
    const centerY = outputBox.scrollTop + outputBox.clientHeight / 2;
    return { centerX, centerY, svgOffsetX };
}

function setSvgSizeFromZoom(svg: SVGSVGElement, scale: number): SvgSize {
    const state = getState();
    const zoom = state.mainZoomPercent / 100;
    const width = svg.viewBox.baseVal.width * scale * zoom;
    const height = svg.viewBox.baseVal.height * scale * zoom;
    svg.style.width = width + 'px';
    svg.style.height = height + 'px';
    return { width, height };
}

function moveScrollToKeepViewportCenter(center: ViewportCenter, oldSize: SvgSize, newSize: SvgSize) {
    const hadWidth = oldSize.width > 0;
    const hadHeight = oldSize.height > 0;
    if (hadWidth) {
        if (hadHeight) {
            // outputBox.scrollLeft = centerX * newWidth / oldWidth - outputBox.clientWidth / 2;
            outputBox.scrollLeft = center.svgOffsetX + (center.centerX - center.svgOffsetX) * newSize.width / oldSize.width - outputBox.clientWidth / 2;
            outputBox.scrollTop = center.centerY * newSize.height / oldSize.height - outputBox.clientHeight / 2;
        }
    }
}
