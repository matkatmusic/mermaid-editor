import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

export async function resetEditorToThreeBlocks() {
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    // await waitMilliseconds(500);
}

// The page sends only `exists` when the badge is missing.
export interface BadgeState { exists: boolean; scrollTop: number; hidden: boolean; visible: boolean; text: string; left: number; top: number; offsetLeft: number; offsetTop: number }

// async function getBadgeState() {
export async function getBadgeState(): Promise<BadgeState> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const badge = document.getElementById('multiSelectBadge');
        if (!badge)
            return { exists: false };
        const rect = badge.getBoundingClientRect();
        const outputRect = document.getElementById('output').getBoundingClientRect();
        return { exists: true, scrollTop: document.getElementById('output').scrollTop, hidden: badge.hidden, visible: rect.width > 0 && rect.height > 0, text: badge.textContent, left: rect.left, top: rect.top, offsetLeft: rect.left - outputRect.left, offsetTop: rect.top - outputRect.top };
    })())`));
}
