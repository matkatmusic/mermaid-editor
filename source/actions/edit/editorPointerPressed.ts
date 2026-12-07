class PointerPressMemory {
    private static instance = new PointerPressMemory();
    public isPointerPressed = false;
    private constructor() {
        document.addEventListener('pointerdown', this.markPointerPressed, true);
        document.addEventListener('pointerup', this.clearPointerPressed, true);
    }
    private markPointerPressed = () => {
        this.isPointerPressed = true;
    };
    private clearPointerPressed = () => {
        this.isPointerPressed = false;
    };
    public static getInstance(): PointerPressMemory {
        return PointerPressMemory.instance;
    }
}
export function getIsPointerPressed() {
    return PointerPressMemory.getInstance().isPointerPressed;
}
