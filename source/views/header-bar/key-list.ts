// Every key here was pressed in the page and did what its row says. The Keys popup shows this list.
export const KEY_GROUPS: { title: string; keys: [string, string][] }[] = [
    {
        title: "Anywhere",
        keys: [
            ["Cmd + S", "Save the diagram"],
            ["Cmd + F", "Go to the search box (not from the Editor Drawer)"],
            ["Cmd + = or Cmd + +", "Zoom in"],
            ["Cmd + -", "Zoom out"],
            ["Esc", "Remove the block selection"],
        ],
    },
    {
        title: "Outside text boxes",
        keys: [
            ["Cmd + Z", "Undo"],
            ["Cmd + Shift + Z", "Redo"],
            [">", "Go to the next decision"],
            ["<", "Go to the previous decision"],
        ],
    },
    {
        title: "Diagram",
        keys: [
            ["Delete or Backspace", "Remove the selected blocks"],
            ["Up arrow", "Select the block above"],
            ["Down arrow", "Select the block below"],
            ["Shift + click a block, then a second block", "Link the two blocks"],
            ["Cmd + click a block", "Add the block to the selection, or take it out"],
            ["Cmd + click an arrow", "Scroll to the start block of the arrow"],
        ],
    },
    {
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
    },
    {
        title: "Right-click menu",
        keys: [
            ["Esc", "Close the menu"],
        ],
    },
];
