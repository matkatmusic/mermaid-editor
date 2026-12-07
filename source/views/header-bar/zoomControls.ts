import { zoomInBtn, zoomLevel, zoomOutBtn, zoomResetBtn } from '../../app/dom.ts';
import { MAX_MAIN_ZOOM, MIN_MAIN_ZOOM, state } from '../../app/state.ts';

export function updateZoomControls() {
    zoomLevel.textContent = `${state.mainZoomPercent}%`;
    zoomInBtn.disabled = state.mainZoomPercent >= MAX_MAIN_ZOOM;
    zoomOutBtn.disabled = state.mainZoomPercent <= MIN_MAIN_ZOOM;
    zoomResetBtn.disabled = state.mainZoomPercent === 100;
}
