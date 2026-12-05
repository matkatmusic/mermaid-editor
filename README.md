# mermaid-editor

## Launch the server

```sh
bun install
bun run build
bun source/app/server.ts
```

The terminal prints the address. Open it in your browser.

To work on the editor code, run `bun run dev --port 4000` instead. It builds `viewer.js` and starts the server in one terminal. See "Work without restarts".

## Options

- `--port 4000`: use this port. With no `--port`, the server picks a free port.
- `--hostname 127.0.0.1`: listen on a different address. The default is `0.0.0.0`.
- `DIAGRAMS_DIR=/path/to/diagrams bun source/app/server.ts`: read `.mmd` files from a different folder. The default is `../diagrams`.

Run `bun run build` again after you change a `.ts` file. The build makes `viewer.js`.

## Work without restarts

Run this command to skip restarting the server after a code change:

```sh
bun run dev --port 3000
```

- It builds `viewer.js` again when a `.ts` file for the page changes. Reload the page to see the change.
- It restarts the server when `server.ts` changes.
- `--port 3000` keeps the same address after each restart. With no `--port`, the server picks a free port.
- When you stop the command, both parts stop together.

You can also run the two parts yourself, each in its own terminal:

```sh
bun --watch source/app/server.ts --port 3000
bun build source/app/viewer.ts --format=iife --define import.meta.main=true --outfile source/app/viewer.js --watch
```

## Run the tests

Run the full test suite with `bun run test`. A plain `bun test <folder>` breaks when the folder has mixed test files.

## Node names

The editor reads the start of each node name to know what the node is. Each kind needs one shape.

| Start of name | Kind | Shape | Example |
| --- | --- | --- | --- |
| `B_` | Static block: one step | `[]` | `B_SAY_HELLO["Say hello"]` |
| `Q_` | Decision: a question | `{}` | `Q_MOOD{"How do you feel?"}` |
| `Q_CHOICE_` | Choice: one answer to a question | `[]` | `Q_CHOICE_MOOD_GOOD["Good"]` |

- Name a choice `Q_CHOICE_<question>_<answer>`. `<question>` is the question name without `Q_`. The editor uses this to match each answer to its question.
- A `Q_` decision can be a choice of the decision before it. Connect them with an arrow, for example `Q_ABOUT --> Q_BROAD_INFORMATION`. The second decision shows as a choice button of the first. After you pick it, its own choices show as buttons.
- A `B_` block with a label like `doThing(x)` is a function call.
- Write each node on its own line, for example `B_SAY_HELLO["Say hello"]`. Do not write the shape inside an arrow line.
- A `B_` block can lead to only one node.
- The editor rejects any other name start. It also rejects round shapes like `([ ])`.
- New nodes get the names `B_NEW_1`, `Q_NEW_1`, and so on.

## Check a diagram

Run this command to check that a `.mmd` file follows the node-name rules above and is valid Mermaid:

```sh
bun /Users/matkatmusicllc/Programming/relationship-mermaid/mermaid-editor/source/command-line/check-diagram.ts <file.mmd>
```

- If the file is correct, the command prints `OK <file>` and exits with code 0.
- If the file has problems, the command prints one problem on each line and exits with code 1. A problem from Mermaid's own parser starts with `Mermaid: `.
- The command uses the same rules as the editor (`source/model/editor-graph-parse.ts`), so a file that passes also opens in the editor.
- The Mermaid check starts Google Chrome with no window, so each check takes a few seconds. Chrome must be at `/Applications/Google Chrome.app`.
- The command changes no diagram file. It makes a temporary Chrome folder and deletes it at the end.

## Features

### Opening and saving files

- **File menu:** click **File** at the top left. The menu holds **New**, **Save**, **Open file...**, **Reset**, **Classes...**, and **Diagrams**. The menu closes after you pick an item. **New** starts a document with one block, `B_NEW`, and 8 classes: `information`, `Decision`, `Yes-path`, `No-path`, `Checkpoint`, `Action`, `Question` and `Answer`. The block has no class until you pick one.
- **Diagrams:** open **Diagrams** in the File menu and pick a `.mmd` file from the diagrams folder.
- **Cmd-S:** does the same as **Save**, also while you type in the source editor. The browser save-page box stays closed.
- **New:** starts a blank diagram with one block, `B_NEW`. The source editor opens. The diagram has no file yet: click **Save** once before you use the node inspector.
- **Open file...:** shows a macOS file window. Pick any `.mmd` file on the computer. The window works on macOS only.
- **Save:** writes the diagram. A diagram from the Diagrams list goes back to the diagrams folder. A file from **Open file...** goes back to its own place. A new diagram asks the browser for a file name.
- **Saves at once:** a change made with the node inspector, the right-click menu, Undo, Redo, or the Classes window saves the file at once. Text you type in the source editor is not saved until you click **Save**.
- **Open again after a refresh:** the server remembers the last file you opened, also after a restart. The page opens it again.
- **Saved view:** the file keeps the selected node, the zoom, and the scroll place in a block of comment lines at its end. Do not edit that block. A click on a node or any save writes it. The next time the file opens, the editor selects that node, sets that zoom, and scrolls to that place. Scrolling alone does not write the block.
- **File name:** the header shows the file name and a short status, for example `Saved accountability.mmd`.

### Live reload from disk

- **Diagrams and opened files:** the server watches the open file. When another program changes it, the page loads the new text.
- **No unsaved edits:** the page loads the new text with no question.
- **Unsaved edits in the source editor:** a box asks: "This file changed on disk. OK loads the disk version. Cancel keeps your unsaved edits." Click **OK** to load the disk text. Click **Cancel** to keep your text.
- **Same text twice:** if you click **Cancel**, the page does not ask again for the same disk text.
- **Undo history:** after a load from disk, Undo starts again from the new text.

### The diagram view

- **Select a node:** click it. The node inspector opens below the diagram. The source editor marks the node's line. The phone view on the right shows the path to that node. Press **Escape** to clear the selection.
<!--
- **Select many nodes:** hold Cmd and click a node to add it to the selection. Hold Cmd and click a selected node to take it out. A click without Cmd selects only that node. Every selected node has the same highlight. While two or more nodes are selected, the node inspector shows no node, and a badge in the upper left corner of the diagram view says `selected: N nodes`. The badge stays in the corner when the diagram scrolls, it is above everything else on the page, and it goes away when one node or no node is selected. Press **Escape** to clear the whole selection.
-->
- **Select many nodes:** hold Cmd and click a node to add it to the selection. Hold Cmd and click a selected node to take it out. A click without Cmd selects only that node. Every selected node has the same highlight. While two or more nodes are selected, the multiple-node inspector takes the place of the node inspector (see below), and a badge in the upper left corner of the diagram view says `selected: N nodes`. The badge stays in the corner when the diagram scrolls, it is above everything else on the page, and it goes away when one node or no node is selected. Press **Escape** to clear the whole selection.
- **Multiple-node inspector:** it lists the ids of the selected nodes. Each change in it applies to all the selected nodes, is one undo step and one save, and keeps the selection, except for the two remove buttons.
  - **Level:** sets the level of every selected node. The list is empty when the levels differ. It is disabled when the **Levels** toggle is off for the class of one selected node.
  - **Align:** the six text align buttons set the justification or the place of the text of every selected node.
  - **Class:** sets the class of every selected node, or **(none)**. It has no **new...** row. The label is empty when the classes differ. The row is hidden when the selected nodes are not all of one type (static, decision or choice).
  - **Shape:** the hexagon and diamond switch shows only when every selected node is a decision.
  - **Connect Parent to Child and Delete Node** and **Disconnect Child and Delete Node:** the two remove buttons remove every selected node.
  - **Swap Positions:** shows only for exactly two static blocks. The two blocks trade their places in the arrows. It is hidden when no arrow goes to or from the two blocks.
  - **Link:** shows only for exactly two nodes. It adds an arrow from the node you selected first to the node you selected second. A static block and a choice have only one arrow out: if the first node is one of these and has an arrow to another node, the new arrow replaces it, and the button picture and tooltip show this. The button is hidden when the first node already has an arrow to the second.
  - **Detach:** takes the middle node out of a chain. Select the 3 nodes of one chain, A to B to C. The arrow from A to B then goes to C and keeps its text, so A and B both lead to C. The button is hidden for other selections and for a choice.
  - **Merge:** undoes Detach. Select 3 nodes where two of them lead to the third. One of the two has no arrow into it: it goes into the middle of the chain. If both have none, the node you selected first stays on top and the node you selected second goes into the middle. The button is hidden for other selections and for a choice. **Detach** and **Merge** can take each other's place, so the second click of a double click on them does nothing.
  - **Filtered route view:** **Swap Positions**, **Link**, **Detach** and **Merge** work as in the full diagram. A selected node that leaves the view also leaves the selection. If the change leaves the view no route to draw, the view turns off.
- **Delete nodes:** press **Delete** or **Backspace** to remove every selected node, the same way the **Connect Parent to Child and Delete Node** button does. A decision with choices keeps the path of its first choice. Press **Command-Delete** or **Command-Backspace** (**Control** on Windows and Linux) to remove every selected node the same way the **Disconnect Child and Delete Node** button does. All the removals are one undo step and one save. The keys work only when the focus is in the diagram view (you clicked a node and have not clicked a text box since). In a text box, Delete edits the text as usual.
- **Move along the arrows:** press the **Up** arrow key to select the node that leads to the selected node. Press the **Down** arrow key to select the node that the selected node leads to. If there are several, the first in the source order wins. The new node is centered. These keys also work only when the focus is in the diagram view.
- **Edit the node text fast:** double-click the text of a node. The text in the **Node text** box becomes selected, so you can type the new text. A double-click on the node outside its text does something else: see "Block size" below.
- **Block size:** a block is as big as its text plus 4 px of space on each side. Text wraps at 80 characters, the width of 80 zero characters. A decision hexagon keeps 24 px of space above and below, because Mermaid draws it that way. A block can have a stored size: the `width` and `height` fields of its props line, `%% ==props==: {"blockId":"<id>","width":240,"height":80}`, above the node. The stored size wins over the automatic size. A double-click on a block outside its text removes its stored size, and the block goes back to its automatic size. This is one undo step. A block with no stored size does nothing. A file from before file format version 2 has its old size, align and note lines changed into props lines when it opens; the next save writes `"fileFormatVersion":2` in the footer.
- **Code blocks:** put three backticks on a line of their own, then the code lines, then three backticks on a line of their own. The lines between the fences show as one code block. It is left-justified, uses a fixed-width font, and keeps every space. The phone view shows the same code block.
- **Subgraphs:** the editor supports Mermaid subgraphs. Write `subgraph <name>` on a line of its own, then the lines of the group, then `end` on a line of its own.
<!-- Shift-click linking is off:
- **Connect two nodes:** click node A, or hold Shift and click node A. Then hold Shift and click node B. The editor adds the line `A -&gt; B`. The node that is selected is the start of the line, so a click on empty space, a new file, a file open, a diagram load, undo, and redo each cancel the start. A Shift-click with no node selected selects that node. A Shift-click on the selected node does nothing. A Shift-click never selects text.
-->
- **Right-click menu:** right-click anywhere in the diagram. A menu opens at the pointer with **Add Decision Block** and **Add Static Block**. The new block has no arrows. **Add Decision Block** also adds **Yes** and **No** choices. The new node is selected and its text is selected, so you can type at once. Press **Escape** or click elsewhere to close the menu.
- **Zoom:** click **+** or **−** to change the zoom by 10 percent. **Cmd-plus** (or **Cmd-=**) and **Cmd-minus** do the same, and the browser page zoom stays off. Click **100%** to reset. The number beside the buttons shows the zoom. The file keeps the zoom.
- **Arrow heads at the edge:** when the end point of a connecting line (the point where its normal arrow head sits) is off screen, the main diagram draws one extra arrow head on that line at the last visible point of the line. It points along the line toward the end point, with its tip just inside the edge of the diagram area. It has the same shape and colour as the normal arrow head. Click it to scroll the diagram so the block at the end of that line is in the center. The click does not select or connect a block. A line with no visible part gets none. When the end point is on screen, only the normal arrow head shows. The extra heads update on scroll, zoom, window resize and every render. The phone view does not use them.
- **Dark mode:** the **Dark mode** box at the top switches the colors. It is on at the start.
- **Decisions:** click the left arrow or the right arrow after **Decisions:** to select and center the previous or next question. The keys **<** and **>** do the same, except while the cursor is in a text box. The counter shows, for example, `3 / 24`.
- **Functions only:** tick **Functions only** to show only the blocks that are function calls, like `doThing(x)`, and the calls between them.
- **Notes:** a node that has a note shows a small dot. The dot color is the opposite of the node color, so it stays easy to see. In the phone view, a node that has a note has a **note** button directly under it. Tap **note** to show the note text under the node, in the width of the node. Tap **hide** to close it. The note shows line breaks and code text as block text does. A tap changes neither the diagram text nor the path in the phone view, and it is not an undo step.
- **Source editor:** click the three-line button between the source editor and the diagram to show or hide the source editor. Type in it to change the diagram at once. A problem shows in the box under the text. Each "Line N" in that box is a link: click it to open the source editor, scroll to line N, and select that line. A node definition that runs over more than one line shows "the definition of ... must start and end on one line". The numbers on the left are line numbers.

### The node inspector

The node inspector shows under the diagram when a node is selected. Its title says what kind of node it is.

- **Node text:** type the new text. **Enter**, **Tab**, or a click away writes it. An empty text is written as `""` in the file, and the node then shows its name. **Shift-Enter** adds a line break and does not write. In the file, a line break is written as `<br/>`, so the node stays on one line. The box shows `<br>`, `<br/>`, `<br />` and a typed `\n` (a backslash and the letter n) as a real line break again. A save writes `<br/>`, but a text that already used `\n` keeps `\n`, so an edit with no change does not change the file. The phone view draws `\n` as a line break too, and the one-line lists show a space for it. Pasted text with line breaks gets the same change. A small line under the box says `shift-enter: new line`. A `"` you type is written as `#quot;` in the file and shows as `"` in every place that shows node text. Text in single backticks, like `` `bytes` ``, shows in a fixed-width font on a light box, with the backticks hidden, in the diagram and in the phone view. This box shows the backticks. A save writes every typed backtick as `#96;` in the file, because Mermaid cannot parse a text that starts with a backtick. A label that already has raw backticks in a file still shows its code spans, and it changes to `#96;` only when you save that node. The diagram gets the code tags before Mermaid sizes the nodes, so the wide text always fits in its node.
- **Text align:** six buttons sit right of the **Static**, **Decision** and **Choice** boxes. The first three set the justification of the text: left, center, right. The last three set the place of the text in the block: top, center, bottom. The buttons that apply to the node are pressed. The choice is saved in the `justification` and `alignment` fields of the node's props line. Center and center is the default and has no fields. The justification shows in the diagram, in the phone view, and in the **Node text** box. The top, center or bottom place shows only in a block that has a stored size, because an automatic block has no spare room. The buttons are hidden while several nodes are selected.
- **Node type row:** three boxes you cannot change: **Static**, **Decision**, **Choice**. The box for the selected node is checked. When a Decision is selected, a slider switch shows next to the boxes: ⬣ on the left (hexagon, written `Q_X{{"text"}}` in the file) and 🔶 on the right (diamond, written `Q_X{"text"}`). The knob sits on the side of the node's current shape. A click on the switch rewrites only that node's declaration, keeps its text, class and arrows, and is one undo step and one save. A new Decision starts as a hexagon. Both shapes are valid in a file, and a loaded file is not changed. The switch is hidden for a static block, a choice, and while several nodes are selected. For a choice, the row also says `- parent: <the question>`, or `parent: none` when no question leads to it.
- **Node Name:** the box and the check line are on one line. It shows the node's name without its first letters: `B_SAY_HELLO` shows `SAY_HELLO`, `Q_MOOD` shows `MOOD`, and `Q_CHOICE_MOOD_GOOD` shows `GOOD`. A choice name also loses the name of its parent question. The check line checks the name on every key you press. It says `result: <the full id>`, or `error: node names cannot contain <the characters>` (a space shows as `space`), or `error: node name cannot be empty`, or an error that the id is already used (also by a choice that the rename would make). The tool adds the first letters for you, and for a choice it adds the parent name too. While you type, the box turns every letter into a capital and every space into `_`, and the caret stays where it is. Other characters stay as typed, so a `-` still shows the error.
- **Rename:** **Enter**, **Tab**, or a click away renames the node in the whole file: its definition, every arrow, and the class lines. Only the whole name changes: renaming `Q_MOOD` does not touch `Q_MOODY`. The note lines are your own text and stay as they are. When you rename a decision, its choices `Q_CHOICE_<old name>_<answer>` get the new name too. If the name has an error and you press **Enter** or **Tab**, the old name comes back and the error stays on screen. If the name has an error and you click away, the bad name stays in the box and the error stays on screen. While the bad name is in the box, a click on another node, a Cmd-click, a double-click, and the **Up** and **Down** arrow keys do not move the selection. A small pop-up says `Fix the bad Node Name first.` and goes away after 4 seconds. The rename is one undo step and one save. The node stays selected.
- **Layout:** from top to bottom: row 1 is the type row with the text align buttons. Row 2 is the Node Name box and its check line. Row 3 is the **Node text** box on the left and the **Notes** box on the right. Row 4 is the **Class** list and the **Destination** box. Row 5 is **Walk back** and the action buttons. The buttons are about 23 percent shorter than before (24 px, was 31 px) and keep the same font size.
- **Inspector height:** drag the top edge of the node inspector up or down to change its height. It is never lower than its natural height. It is never higher than half of the space that the diagram and the node inspector share. The **Node text** and **Notes** boxes use the extra height. The height is not saved: after a reload, the node inspector has its natural height.
- **Class:** see "Classes" below.
- **Level:** a list in the **Class** row: **none**, **1** to **5**. **5** is the most important level, **1** the least. The level is saved in the node's props line, `%% ==props==: {"blockId":"NODE_ID","level":1}`. **none** removes the property. One change is one undo step. In the diagram, a block with a level shows a badge such as **⇧5** at its top, a thicker border for a larger level, and its class color, darker and greyer for a smaller level. The list is disabled, and the diagram shows no level marks, for a block of a class with its **Levels** toggle off.
- **Notes:** type a note about the node. The note is saved in the node's props line, `%% ==props==: {"blockId":"NODE_ID","note":"..."}`. The `blockId` links the line to its node; the editor writes it above the node. **Enter** or a click away writes it. **Shift-Enter** adds a line break; in the file it is written as `<br/>` inside that one line, and the box shows `<br>`, `<br/>` and `<br />` as a real line break again. A small line under the box says `shift-enter: new line`.
- **Destination:** blocks and choices have this text box. It sets the one node that this node leads to. The box shows the current destination. Click the box to open the list of all entries. Type to filter the list: an entry stays when the text you type is in its node text or in its node id, and capital letters do not matter. The list has **Terminal** for none, **New static block**, **New Decision block**, and every other node. Press the **Down** and **Up** arrow keys to move in the list. Press **Enter** to pick the marked entry, or click an entry. Press **Escape** or click elsewhere to close the list and show the current destination again. The list opens above the box. The arrows that lead into this node stay. Each entry shows the node text on one line: `#quot;` shows as `"` and a line break shows as a space.
- **Walk back:** the first button of the action button row. It selects the node that leads to this node. If several nodes lead to it, a window asks which one. The window shows the node text on one line, the same way as the **Destination** list.
- **Connect Parent to Child and Delete Node:** removes the node. For a block, the nodes before it are joined to the node after it. A new arrow keeps the text of the arrow into the removed node. If that arrow has no text, the new arrow gets the text of the arrow out of the removed node. A question with no choices goes at once.
- **Remove one choice:** select the choice and click **Remove choice**. The button takes the place of the two delete buttons. **Delete** and **Command-Delete** remove no choice. When you select several nodes and one of them is a choice, the two delete buttons are off.
- **Disconnect Child and Delete Node:** removes the node and every arrow into it and out of it. No new arrow is added. A question goes with its choices, and the blocks after the choices stay.
- **Remove a question with choices:** **Connect Parent to Child and Delete Node** shows three buttons. Click **Next replacement path** to pick which choice carries on. Click **Confirm removal** to remove the question and its choices. Click **Cancel removal** to stop.

These buttons change with the node kind.

| Button | On | What it does |
| --- | --- | --- |
| **Add choice** | question | Adds a new choice, "New choice", and selects it. |
| **Remove choices** | question | Removes every choice of the question and its arrows. |
| **Remove choice** | choice | Removes this choice and its arrows. The blocks after it stay. Selects the question. |
| **add Decision block after** | block, choice | Adds a new decision after the node. The node's old next node follows the new **Yes** choice. |
| **Insert decision block after** | block, choice | The same as **add Decision block after**. |
| **Insert static block after** | block, choice | Adds a new block between the node and its old next node. |
| **add static block after** | choice | Adds a new block as the next node. The old arrow goes. |
| **insert static block before** | question, block | Adds a new block between the node and the nodes that lead to it. |
| **insert Decision & leading choice before** | question, block | Adds a new decision with one choice between the node and the nodes that lead to it. The choice leads to the node. |

- After a button adds a new node, the new node is selected and its text is selected. **Insert static block after**, **add Decision block after**, and **insert Decision & leading choice before** also scroll the new block to the middle of the diagram.

### Undo and redo

- Click the undo button (the left curved arrow, "Undo edit") or the redo button (the right curved arrow, "Redo edit") at the top.
- Each change from the node inspector, the right-click menu, or the Classes window is one step.
- Typing in the source editor starts the history again from that text.
- **Cmd-Z** is undo. **Cmd-Shift-Z** is redo. They do nothing while the cursor is in a text box (the node inspector boxes, the search box, the source editor). There the browser keeps its own text undo.

### Search

- Press **Cmd-F** to put the cursor in **Search nodes** and select its text. The browser find box stays closed.
- Type in **Search nodes** at the top. The editor searches the text in the source editor. Capital letters do not matter. Each place where the text appears is one match. This works even when the diagram has a syntax error.
- Each key you type searches again. The first match is selected in the source editor and scrolled into view there. The cursor stays in the **Search nodes** box. If the drawer is closed, the search opens it.
- If the diagram has no syntax error and the match is on a line that holds a node, that node is also selected and moved into the center of the diagram. On a line with an arrow, the node is the one whose name or text holds the match. If the match is on the arrow, the first node of the line is used.
- The counter shows the match number, for example `1 / 3`. After an edit, the count updates.
- With two or more matches, click the left angle or the right angle to go to the previous or next match. The list wraps around.
- Click the **×** to clear the search.

### Classes

A class gives nodes a fill color and a stroke color. The file keeps classes as Mermaid `classDef` lines and `class` lines.

- **Class picker:** in the node inspector, click the **Class:** button. The menu shows every class with its colors. Pick a class to set it on the node. Pick **(none)** to remove the class. Pick **new...** to make a class and set it on the node. The menu is as wide as the longest class name. It shows all classes at once and has a scroll bar only when the window is too small. It opens upward when the list fits above the button, or when there is more room above than below.
- **Classes...:** in the File menu, opens a window with one row for each class. Each row has a fill color box, a stroke color box, a **Levels** toggle, a **Level 1** color box, a **Level 5** color box, a name box, and **Delete**. One header row shows **fill**, **stroke**, **Levels**, **Level 1** and **Level 5** above their columns. The **Levels** toggle is on for a new class. When it is off, the row hides the two level color boxes, each block of the class has the level 5 color, the normal border and no level badge, and the **Level** list of such a block is disabled. The saved level of each block stays in the file. An off toggle is saved on the class line as `levels:off`. Change a color or the name to update the class at once. The two level colors set the fill of a block with a level: level 1 and level 5 get these colors, and levels 2 to 4 are even steps between them. With no picked color, level 5 is the fill color and level 1 is a dark shade of it. A picked color is saved on the class line, `classDef NAME fill:#c8f7c5,stroke:#6da26f,level1:#556655,level5:#c8f7c5`. **Delete** comments out the class line in the file. **New...** opens the New class window. **Close** closes the window.
- **New class window:** type a **Name**. Pick **Fill** and **Stroke** colors. Click **Create**. The name must not be empty and must not be taken. Click **Cancel** to stop. A color box opens the color picker only when you click the color box itself.

### The phone view and paths

The phone frame on the right shows the diagram one step at a time, like a person who follows the diagram.

- **Several start nodes:** a start node is a node with no arrow into it. If the diagram has more than one, the frame shows only "Select a starting node to walk a path through that diagram" until you click a node in the diagram. **Reset decisions** brings that text back. A diagram with one start node does not show it.
- **Click a node in the diagram:** the frame shows the path from a start node to the clicked node. A clicked start node starts the walk at that node. If more than one path leads to the node, the shortest one is used. The walk then goes on to the next open question, and the frame draws a pulsing orange border around the clicked node for a few seconds. A clicked choice shows as the chosen answer.
- **Click a block or a question in the frame:** the main diagram scrolls so that block is in the center. The block is selected too. The scroll is smooth.
- **Text in the frame:** each block follows the justification set with the text align buttons. Code text is 13 px, the same size as a picked choice button, in every row.
- **Walk the diagram:** the frame shows the start. Click a choice button to answer a question. The next steps show. Past answers are dimmed. A question that has only one choice is answered for you.
- **Change an answer:** click a dimmed choice that has the return arrow to switch to that answer.
- **Side paths:** when more than one node leads into a block of the frame, a button such as **(2)** sits at the right, directly above that block. There is one button for each other node that leads into it, when the path through that node has no ancestor node in common with the path of the walk. Two choices of one question that join again get no button. If the walk starts at the block, the paths are compared with each other. The number counts the nodes of that side path, back to its start node or to a node that the frame already shows. Click the button to open the side path, and click **hide** to close it. A decision on a side path shows only the choice that leads there. A side node with side paths of its own gets its own buttons. Click a side node to select it and to walk the path to it. The diagram text does not change.
- **Undo, Reset decisions:** after the first answer, **Undo** takes back the last answer. **Reset decisions** clears all answers. **Reset** in the File menu clears the answers too.
- **Write path:** after the first answer, click **Write path**. The editor saves the path you chose as a new file named `<name>-path-<N>.mmd`. N is one more than the highest number already used. A diagram from the Diagrams list writes the file into the diagrams folder. A file from **Open file...** asks you once to pick a folder in the browser.
- **Export all paths:** click **Export all paths** at the top. The editor writes one file for every full path from every start node of the diagram, with the same names and numbers. The status shows `Writing 2/9 paths`. While it runs, the editing controls are locked.

## Server routes

- `GET /`, `GET /viewer.js`, `GET /mermaid.min.js`: the page, its code, and Mermaid.
- `GET /api/diagrams`: list the `.mmd` files in the diagrams folder.
- `GET /api/diagrams/<name>`: read a diagram. It also records the diagram as the last opened file.
- `PUT /api/diagrams/<name>`: write a diagram.
- `GET /api/watch/<name>`: an event stream that sends a message when that diagram changes on disk.
- `GET /api/open-file`: show the macOS file window and read the file you pick. It records the path as the last opened file.
- `PUT /api/open-file`: write the opened file.
- `GET /api/opened-file`: read the opened file again.
- `GET /api/watch-opened`: an event stream that sends a message when the opened file changes on disk.
- `GET /api/last-opened`: tell the page which file to open at start-up.
