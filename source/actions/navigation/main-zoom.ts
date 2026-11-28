// import { MAX_MAIN_ZOOM, MIN_MAIN_ZOOM, state } from '../../app/state.ts';
import { MAIN_ZOOM_STEP, MAX_MAIN_ZOOM, MIN_MAIN_ZOOM, state } from '../../app/state.ts';
import { applyMainZoom } from '../../views/main-diagram/zoom.ts';
// import { zoomInBtn, zoomOutBtn } from '../../app/dom.ts';
import { zoomInBtn, zoomOutBtn, zoomResetBtn } from '../../app/dom.ts';

export function setMainZoomPercent(percent: number) {
    state.mainZoomPercent = Math.max(MIN_MAIN_ZOOM, Math.min(MAX_MAIN_ZOOM, Math.round(percent)));
    applyMainZoom();
}

function applyZoomIn() {
    setMainZoomPercent(state.mainZoomPercent + MAIN_ZOOM_STEP);
}
zoomInBtn.addEventListener('click', applyZoomIn);

function applyZoomOut() {
    setMainZoomPercent(state.mainZoomPercent - MAIN_ZOOM_STEP);
}
zoomOutBtn.addEventListener('click', applyZoomOut);

function resetZoom() {
    setMainZoomPercent(100);
}
zoomResetBtn.addEventListener('click', resetZoom);

function zoomOnCmdPlusMinus(event: KeyboardEvent) {
    if (!event.metaKey)
        return;
    const isZoomIn = event.key === '+' || event.key === '=';
    const isZoomOut = event.key === '-';
    if (isZoomIn) {
        event.preventDefault();
        zoomInBtn.click();
    }
    else if (isZoomOut) {
        event.preventDefault();
        zoomOutBtn.click();
    }
}
document.addEventListener('keydown', zoomOnCmdPlusMinus);
