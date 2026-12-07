import { executeExpression } from "../../cdp.ts";
import { selectEditorNode, setEditorSource, resetEditorFixture } from "../../editor-helpers.ts";
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView } from "../../filtered-route-view-helpers.ts";
import { setSearchQuery } from "../../search-helpers.ts";

// "hidden" is only in comment lines.
// "mixed" is in a comment, then in a block.
// "information" is first in a class line.
function getPopupSource(): string {
    return [
        'flowchart TD',
        '  %% hidden one',
        '  %% hidden two',
        '  %% mixed comment',
        '  B_A["mixed block"]',
        '  class B_A information',
        '  classDef information fill:#ffffff,stroke:#000000',
    ].join("\n");
}

function buildTallBlockLines(): string[] {
    const blockLines: string[] = [];
    for (let index = 0; index < 60; index++) {
        blockLines.push(`  B_N${index}["step ${index}"]`);
    }
    return blockLines;
}

function buildTallArrowLines(): string[] {
    const arrowLines: string[] = [];
    for (let index = 0; index < 59; index++) {
        arrowLines.push(`  B_N${index} --> B_N${index + 1}`);
    }
    return arrowLines;
}

function buildTallCommentSource(): string {
    const blockLines = buildTallBlockLines();
    const arrowLines = buildTallArrowLines();
    return [
        'flowchart TD',
        '  %% B_N0 --> B_N59',
        ...blockLines,
        ...arrowLines,
        '  %% ==props==: {"blockId":"B_N59","note":"noteword"}',
    ].join("\n");
}

// 60 blocks are taller than the main view.
// The first and last lines name the last block, which is off screen.
export function getTallCommentSource(): string {
    return buildTallCommentSource();
}

// The undeclared ids on the arrow line are a parse error.
export function getParseErrorSource(): string {
    return [
        'flowchart TD',
        '  %% hidden one',
        '  B_A --> B_B',
    ].join("\n");
}

export async function searchForPopup(query: string, source: string = getPopupSource()) {
    await resetEditorFixture();
    await setEditorSource(source);
    await selectEditorNode(null);
    await setSearchQuery('');
    await setSearchQuery(query);
}

// The Yes filtered route view hides the block with the text "No block".
export async function searchInFilteredRouteView(query: string) {
    await resetEditorFixture();
    await setEditorSource(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await setSearchQuery('');
    await setSearchQuery(query);
}

export async function isPopupVisible() {
    return executeExpression<boolean>(`Boolean(document.getElementById('notInDiagramPopup')?.checkVisibility())`);
}

export async function readPopupText() {
    return executeExpression<string>(`document.getElementById('notInDiagramPopup').textContent`);
}

export async function readViewScroll() {
    return executeExpression<string>(`[document.getElementById('output').scrollLeft, document.getElementById('output').scrollTop].join()`);
}

// A test clock: the page holds each 3 second timer until the test ends it.
export async function installHeldPopupTimers() {
    await executeExpression(`(() => {
        window.realSetTimeout = window.setTimeout;
        window.heldPopupTimers = [];
        window.setTimeout = (callback, delay, ...callbackArguments) => {
            if (delay !== 3000)
                return window.realSetTimeout(callback, delay, ...callbackArguments);
            window.heldPopupTimers.push(callback);
            return 0;
        };
    })()`);
}

export async function triggerNewestPopupTimer() {
    await executeExpression("window.heldPopupTimers.pop()()");
}
