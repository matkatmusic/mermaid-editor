import { expect, mock, test } from "bun:test";

function createFakeButton() {
    const clickListeners: (() => void)[] = [];
    function addClickListener(_eventName: string, listener: () => void) {
        clickListeners.push(listener);
    }
    function triggerClick() {
        for (const listener of clickListeners) {
            listener();
        }
    }
    return { type: "", className: "", dataset: {} as Record<string, string>, textContent: "", addEventListener: addClickListener, click: triggerClick };
}

function installFakeDocument() {
    const fakeButtons: ReturnType<typeof createFakeButton>[] = [];
    function createElement() {
        const button = createFakeButton();
        fakeButtons.push(button);
        return button;
    }
    globalThis.document = { createElement } as unknown as Document;
    return fakeButtons;
}

function installCodeBoxMock(sourceText: string) {
    const scrollToLineCalls: number[] = [];
    const selectionRangeCalls: [number, number][] = [];
    const fakeCodeBox = {
        value: sourceText,
        setScrollToLine: (lineIndex: number) => scrollToLineCalls.push(lineIndex),
        focus: () => undefined,
        setSelectionRange: (start: number, end: number) => selectionRangeCalls.push([start, end]),
    };
    function createCodeBoxModule() {
        return { codeBox: fakeCodeBox };
    }
    mock.module("../../app/dom.ts", createCodeBoxModule);
    return { scrollToLineCalls, selectionRangeCalls };
}

function installDrawerOpenMock() {
    const drawerOpenCalls: boolean[] = [];
    function setDrawerOpen(open: boolean) {
        drawerOpenCalls.push(open);
    }
    function createDrawerOpenModule() {
        return { setDrawerOpen };
    }
    mock.module("./drawerOpen.ts", createDrawerOpenModule);
    return drawerOpenCalls;
}

function installEditorModuleMocks(sourceText: string) {
    const codeBoxCalls = installCodeBoxMock(sourceText);
    const drawerOpenCalls = installDrawerOpenMock();
    return { drawerOpenCalls, ...codeBoxCalls };
}

async function loadErrorLineLinksWithFakeDom(sourceText: string) {
    const fakeButtons = installFakeDocument();
    const editorCalls = installEditorModuleMocks(sourceText);
    const { renderErrorMessageWithLineLinks } = await import("./errorLineLinks.ts");
    const renderedPieces: unknown[] = [];
    function replaceChildren(...pieces: unknown[]) {
        renderedPieces.push(...pieces);
    }
    const fakeElement = { replaceChildren } as unknown as HTMLElement;
    return { renderErrorMessageWithLineLinks, fakeElement, fakeButtons, renderedPieces, ...editorCalls };
}

async function assertEachLineReferenceBecomesAButton() {
    // Scenario: one "Line 2" reference renders text, a button, then text.
    // load the module with a stand-in page and editor.
    const { renderErrorMessageWithLineLinks, fakeElement, fakeButtons, renderedPieces } = await loadErrorLineLinksWithFakeDom("a\nb\nc");
    // render the message.
    renderErrorMessageWithLineLinks(fakeElement, "Error on Line 2: bad");
    // the pieces are text, one button, text.
    expect(renderedPieces).toEqual(["Error on ", fakeButtons[0], ": bad"]);
    // the button shows the label and the line number.
    expect(fakeButtons[0].textContent).toBe("Line 2");
    expect(fakeButtons[0].dataset.line).toBe("2");
    expect(fakeButtons[0].className).toBe("error-line-link");
}

async function assertClickingTheButtonSelectsThatSourceLine() {
    // Scenario: clicking the "Line 2" button selects the whole second source line.  load the module with a three-line source.
    const { renderErrorMessageWithLineLinks, fakeElement, fakeButtons, drawerOpenCalls, scrollToLineCalls, selectionRangeCalls } = await loadErrorLineLinksWithFakeDom("aa\nbbb\nc");
    // render a message with a "Line 2" reference.
    renderErrorMessageWithLineLinks(fakeElement, "Line 2");
    // click the button.
    fakeButtons[0].click();
    // the drawer opens.
    expect(drawerOpenCalls).toEqual([true]);
    // the editor scrolls to the second line (zero-based index 1).
    expect(scrollToLineCalls).toEqual([1]);
    // the selection covers "bbb": characters 3 to 6.
    expect(selectionRangeCalls).toEqual([[3, 6]]);
}

test("test_renderErrorMessageWithLineLinks_turns_each_line_reference_into_a_button", assertEachLineReferenceBecomesAButton);
test("test_renderErrorMessageWithLineLinks_button_click_selects_that_source_line", assertClickingTheButtonSelectsThatSourceLine);
