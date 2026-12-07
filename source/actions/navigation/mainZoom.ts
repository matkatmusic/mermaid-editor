// import { MAX_MAIN_ZOOM, MIN_MAIN_ZOOM, state } from '../../app/state.ts';
// import { MAIN_ZOOM_STEP, MAX_MAIN_ZOOM, MIN_MAIN_ZOOM, state } from '../../app/state.ts';
import { getMainZoomStep, getMaxMainZoom, getMinMainZoom, getState } from '../../app/state.ts';
import { applyMainZoom } from '../../views/main-diagram/zoom.ts';
import { isCommandKeyHeld } from '../../model/keyNames.ts';
// import { zoomInBtn, zoomOutBtn } from '../../app/dom.ts';
import { diagramBox, outputBox, zoomInBtn, zoomOutBtn, zoomResetBtn } from '../../app/dom.ts';

export function setMainZoomPercent(percent: number) {
    const state = getState();
    const MIN_MAIN_ZOOM = getMinMainZoom();
    const MAX_MAIN_ZOOM = getMaxMainZoom();
    state.mainZoomPercent = Math.max(MIN_MAIN_ZOOM, Math.min(MAX_MAIN_ZOOM, Math.round(percent)));
    applyMainZoom();
}

function applyZoomIn() {
    const state = getState();
    const MAIN_ZOOM_STEP = getMainZoomStep();
    setMainZoomPercent(state.mainZoomPercent + MAIN_ZOOM_STEP);
}

function applyZoomOut() {
    const state = getState();
    const MAIN_ZOOM_STEP = getMainZoomStep();
    setMainZoomPercent(state.mainZoomPercent - MAIN_ZOOM_STEP);
}

function resetZoom() {
    setMainZoomPercent(100);
}

// Fit skips the MIN_MAIN_ZOOM clamp: the whole diagram must fit, however large it is.
function applyZoomToFit() {
    const state = getState();
    const MAX_MAIN_ZOOM = getMaxMainZoom();
    const FIT_MARGIN_BOTH_SIDES_PX = 24;
    const svg = diagramBox.querySelector('svg')!;
    const widthShare = (outputBox.clientWidth - FIT_MARGIN_BOTH_SIDES_PX) / (svg.viewBox.baseVal.width * state.diagramScale!);
    const heightShare = (outputBox.clientHeight - FIT_MARGIN_BOTH_SIDES_PX) / (svg.viewBox.baseVal.height * state.diagramScale!);
    const fitPercent = Math.floor(Math.min(widthShare, heightShare) * 100);
    state.mainZoomPercent = Math.max(1, Math.min(MAX_MAIN_ZOOM, fitPercent));
    applyMainZoom();
    const svgRect = svg.getBoundingClientRect();
    const paneRect = outputBox.getBoundingClientRect();
    outputBox.scrollLeft += svgRect.left + svgRect.width / 2 - paneRect.left - outputBox.clientWidth / 2;
    outputBox.scrollTop += svgRect.top + svgRect.height / 2 - paneRect.top - outputBox.clientHeight / 2;
}

function closeZoomMenu() {
    (document.getElementById('mainZoomControls') as HTMLDetailsElement).open = false;
}

function applyZoomOnCmdPlusMinus(event: KeyboardEvent) {
    // if (!event.metaKey)
    const isCommandHeld = isCommandKeyHeld(event);
    if (!isCommandHeld)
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

export function initMainZoomListeners() {
    zoomInBtn.addEventListener('click', applyZoomIn);
    zoomOutBtn.addEventListener('click', applyZoomOut);
    zoomResetBtn.addEventListener('click', resetZoom);
    document.getElementById('zoomToFitBtn')!.addEventListener('click', applyZoomToFit);
    document.getElementById('zoomMenuItems')!.addEventListener('click', closeZoomMenu);
    document.addEventListener('keydown', applyZoomOnCmdPlusMinus);
}
// initMainZoomListeners();
