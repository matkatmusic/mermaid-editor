class OutputPointerHoldState {
    private static instance: OutputPointerHoldState | null = null;
    public outputPointerHeld: Promise<void> | null = null;

    private constructor() {}

    public static getInstance(): OutputPointerHoldState {
        if (OutputPointerHoldState.instance === null) {
            OutputPointerHoldState.instance = new OutputPointerHoldState();
        }
        return OutputPointerHoldState.instance;
    }
}

export function getOutputPointerHeld() {
    return OutputPointerHoldState.getInstance().outputPointerHeld;
}

export function setOutputPointerHoldUntilPointerIsUp() {
    const holdState = OutputPointerHoldState.getInstance();
    holdState.outputPointerHeld = new Promise<void>((resolve) => {
        function clearHold() {
            holdState.outputPointerHeld = null;
            resolve();
        }
        // pointerup, mouseup, click and dblclick run in one task; the timeout lets them reach the old nodes first.
        function scheduleClearHold() {
            setTimeout(clearHold, 0);
        }
        document.addEventListener('pointerup', scheduleClearHold, { once: true, capture: true });
        document.addEventListener('pointercancel', scheduleClearHold, { once: true, capture: true });
    });
}
