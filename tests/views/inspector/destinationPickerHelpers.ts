import { executeExpression, send } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";

export function getDestinationPickerSource(): string {
    return [
        "flowchart TD", '  B_START["Start"]', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  B_END["End"]',
        '  B_BANANA["Banana split"]', '  B_CHERRY_PIE["Cherry"]',
        "  B_START --> Q_ASK", "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
    ].join("\n");
}

export async function selectChoiceWithDestinationPicker() {
    await resetEditorFixture();
    await setEditorSource(getDestinationPickerSource());
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_YES");
}

export async function getPickerState(): Promise<{ inputValue: string; listIsOpen: boolean; listTexts: string[]; highlightedText: string | null; selectOptionTexts: string[] }> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const list = document.getElementById('destinationList');
        const items = [...list.querySelectorAll('[role="option"]')];
        const highlighted = items.find((item) => item.getAttribute('aria-selected') === 'true');
        return {
            inputValue: document.getElementById('destinationInput').value, listIsOpen: !list.hidden,
            listTexts: items.map((item) => item.textContent), highlightedText: highlighted ? highlighted.textContent : null,
            selectOptionTexts: [...document.querySelectorAll('#destinationSelect option')].map((option) => option.textContent),
        };
    })())`));
}

export async function dispatchMouseClickOnSelector(selector: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
}

export async function insertTextIntoDestinationInput(text: string) {
    await dispatchMouseClickOnSelector("#destinationInput");
    await executeExpression("document.getElementById('destinationInput').select()");
    await send("Input.insertText", { text });
}
