import { executeExpression, send, waitForRender } from "./cdp.ts";

// Node runs these tests with type stripping, which rejects enum syntax, so these are classes with static members.
export class Modifier {
    public static readonly None = 0;
    public static readonly Alt = 1;
    public static readonly Control = 2;
    public static readonly Meta = 4;
    public static readonly Shift = 8;
}

export class KeyName {
    public static readonly Tab = "Tab" as const;
    public static readonly Enter = "Enter" as const;
    public static readonly Backspace = "Backspace" as const;
    public static readonly Delete = "Delete" as const;
    public static readonly Escape = "Escape" as const;
    public static readonly ArrowUp = "ArrowUp" as const;
    public static readonly ArrowDown = "ArrowDown" as const;
    public static readonly Z = "z" as const;
    public static readonly UpperZ = "Z" as const;
    public static readonly S = "s" as const;
    public static readonly F = "f" as const;
    public static readonly Equal = "=" as const;
    public static readonly Plus = "+" as const;
    public static readonly Minus = "-" as const;
    public static readonly GreaterThan = ">" as const;
    public static readonly LessThan = "<" as const;
}
type KeyNameValue = (typeof KeyName)[Exclude<keyof typeof KeyName, "prototype">];

class KeyCodes {
    public static readonly byKeyName: Record<KeyNameValue, { code: string; windowsVirtualKeyCode: number }> = {
        Tab: { code: "Tab", windowsVirtualKeyCode: 9 },
        Enter: { code: "Enter", windowsVirtualKeyCode: 13 },
        Backspace: { code: "Backspace", windowsVirtualKeyCode: 8 },
        Delete: { code: "Delete", windowsVirtualKeyCode: 46 },
        Escape: { code: "Escape", windowsVirtualKeyCode: 27 },
        ArrowUp: { code: "ArrowUp", windowsVirtualKeyCode: 38 },
        ArrowDown: { code: "ArrowDown", windowsVirtualKeyCode: 40 },
        z: { code: "KeyZ", windowsVirtualKeyCode: 90 },
        Z: { code: "KeyZ", windowsVirtualKeyCode: 90 },
        s: { code: "KeyS", windowsVirtualKeyCode: 83 },
        f: { code: "KeyF", windowsVirtualKeyCode: 70 },
        "=": { code: "Equal", windowsVirtualKeyCode: 187 },
        "+": { code: "Equal", windowsVirtualKeyCode: 187 },
        "-": { code: "Minus", windowsVirtualKeyCode: 189 },
        ">": { code: "Period", windowsVirtualKeyCode: 190 },
        "<": { code: "Comma", windowsVirtualKeyCode: 188 },
    };
}

// Presses and releases one key with the real keyboard path of the browser.
export async function dispatchKeyPress(keyName: KeyNameValue, modifiers: number = Modifier.None) {
    const keyEvent = { key: keyName, modifiers, ...KeyCodes.byKeyName[keyName] };
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...keyEvent });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...keyEvent });
    await executeExpression("editorActionPromise");
    await waitForRender();
}

// Presses and releases Enter with Shift held; the "\r" text makes a textarea insert its line break.
export async function dispatchShiftEnterKeyPress() {
    const keyEvent = { key: "Enter", modifiers: Modifier.Shift, ...KeyCodes.byKeyName.Enter };
    await send("Input.dispatchKeyEvent", { type: "keyDown", text: "\r", ...keyEvent });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...keyEvent });
}

// Presses and releases the left mouse button at the center of the node.
export async function dispatchMouseClickOnNode(id: string, modifiers: number = Modifier.None) {
    // const center = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        node.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = node.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1, modifiers });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1, modifiers });
    await waitForRender();
}

export async function getHighlightedNodeIds(): Promise<string[]> {
    // const json = await executeExpression(`JSON.stringify([...document.querySelectorAll('#diagram .editor-selected')].map((el) => el.id.match(/flowchart-(.+)-\\d+$/)[1]).sort())`);
    const json = await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#diagram .editor-selected')].map((el) => el.id.match(/flowchart-(.+)-\\d+$/)[1]).sort())`);
    // return JSON.parse(json);
    return JSON.parse(json) as string[];
}
