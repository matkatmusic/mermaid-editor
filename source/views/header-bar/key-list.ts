interface KeyGroup {
    title: string;
    keys: [string, string][];
}

function getAnywhereKeyGroup(): KeyGroup {
    return {
        title: "Anywhere",
        keys: [
            ["Cmd + S", "Save the diagram"],
            ["Cmd + F", "Go to the search box (not from the Editor Drawer)"],
            ["Cmd + = or Cmd + +", "Zoom in"],
            ["Cmd + -", "Zoom out"],
            ["Esc", "Remove the block selection"],
        ],
    };
}

function getOutsideTextBoxesKeyGroup(): KeyGroup {
    return {
        title: "Outside text boxes",
        keys: [
            ["Cmd + Z", "Undo"],
            ["Cmd + Shift + Z", "Redo"],
            [">", "Go to the next decision"],
            ["<", "Go to the previous decision"],
        ],
    };
}

function getDiagramKeyGroup(): KeyGroup {
    return {
        title: "Diagram",
        keys: [
            ["Delete or Backspace", "Remove the selected blocks"],
            ["Up arrow", "Select the block above"],
            ["Down arrow", "Select the block below"],
            // ["Shift + click a block, then a second block", "Link the two blocks"],
            ["Cmd + click a block", "Add the block to the selection, or take it out"],
            ["Cmd + click an arrow", "Scroll to the start block of the arrow"],
        ],
    };
}

function getEditorDrawerTypingKeys(): [string, string][] {
    return [
        ["Cmd + F", "Find and replace"],
        ["Cmd + Z", "Undo typing"],
        ["Cmd + Shift + Z", "Redo typing"],
        ["Tab", "Indent more"],
        ["Shift + Tab", "Indent less"],
    ];
}

function getEditorDrawerKeyGroup(): KeyGroup {
    return {
        title: "Editor Drawer",
        keys: [
            ...getEditorDrawerTypingKeys(),
            ["Cmd + D", "Select the next same word"],
            ["Option + Up or Down arrow", "Move the line"],
            ["Shift + Option + Up or Down arrow", "Copy the line"],
            ["Esc", "Remove the text selection and close find; press again to clear the block"],
        ],
    };
}

function getNodeInspectorKeyGroup(): KeyGroup {
    return {
        title: "Node inspector",
        keys: [
            ["Enter or Tab in Node Name", "Save the name"],
            ["Enter or Tab in Node text", "Save the text"],
            ["Enter in Notes", "Save the note"],
            ["Shift + Enter in Node text or Notes", "Start a new line"],
            ["Up or Down arrow in Destination", "Move in the list"],
            ["Enter in Destination", "Pick the destination"],
            ["Esc in Destination", "Close the list"],
        ],
    };
}

function getRightClickMenuKeyGroup(): KeyGroup {
    return {
        title: "Right-click menu",
        keys: [
            ["Esc", "Close the menu"],
        ],
    };
}

// Each key was tested in the page. The Keys popup shows this list.
export function getKeyGroups(): KeyGroup[] {
    return [
        getAnywhereKeyGroup(),
        getOutsideTextBoxesKeyGroup(),
        getDiagramKeyGroup(),
        getEditorDrawerKeyGroup(),
        getNodeInspectorKeyGroup(),
        getRightClickMenuKeyGroup(),
    ];
}
