import { inspectorNotice } from '../../app/dom.ts';

// let hideNoticeTimer: ReturnType<typeof setTimeout> | undefined;

class HideNoticeTimer {
    private static readonly instance: HideNoticeTimer = new HideNoticeTimer();
    public handle: ReturnType<typeof setTimeout> | undefined = undefined;

    private constructor() {}

    public static getInstance(): HideNoticeTimer {
        return HideNoticeTimer.instance;
    }
}

export function renderInspectorNotice(text: string) {
    inspectorNotice.textContent = text;
    inspectorNotice.hidden = false;
    const hideNoticeTimer = HideNoticeTimer.getInstance();
    clearTimeout(hideNoticeTimer.handle);
    hideNoticeTimer.handle = setTimeout(hideInspectorNotice, 4000);
}

function hideInspectorNotice() {
    inspectorNotice.hidden = true;
}
