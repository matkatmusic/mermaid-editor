import { actionMenuPicture, diagramBox, viewportMenu } from '../../app/dom.ts';
import { findChangedBlockIds } from '../../model/changed-blocks.ts';
import { getActionMenuPictures } from './action-menu-pictures.ts';
import { getNodeId } from './render-helpers.ts';
import type { MenuContext, MenuItem } from './viewport-menu-conditions.ts';
import { getMenuItems } from './viewport-menu-items.ts';

// The menu context of the open menu: the hover reads the blocks and the selection from it.
class OpenMenuContextMemory {
    private static instance = new OpenMenuContextMemory();
    public context: MenuContext | null = null;
    private constructor() {}
    public static getInstance(): OpenMenuContextMemory {
        return OpenMenuContextMemory.instance;
    }
}

export function setOpenMenuContext(context: MenuContext) {
    OpenMenuContextMemory.getInstance().context = context;
}

export function clearMenuHover() {
    actionMenuPicture.hidden = true;
    for (const nodeEl of diagramBox.querySelectorAll('g.node.menu-dimmed'))
        nodeEl.classList.remove('menu-dimmed');
}

function setPictureBoxBesideMenu(button: HTMLElement) {
    const pictureBoxWidth = 294;
    const pictureBoxHeight = 170;
    const menuBox = viewportMenu.getBoundingClientRect();
    const hasRoomRightOfMenu = menuBox.right + 8 + pictureBoxWidth <= window.innerWidth;
    actionMenuPicture.style.left = (hasRoomRightOfMenu ? menuBox.right + 8 : menuBox.left - 8 - pictureBoxWidth) + 'px';
    actionMenuPicture.style.top = Math.min(button.getBoundingClientRect().top, window.innerHeight - pictureBoxHeight) + 'px';
}

function findMenuItemOfAction(menuAction: string | undefined): MenuItem {
    for (const candidate of getMenuItems()) {
        const isItemOfAction = candidate.action === menuAction;
        if (isItemOfAction)
            return candidate;
    }
    throw new Error(`No menu item has the action ${menuAction}`);
}

function addDimmingToBlocksTheItemLeavesAlone(item: MenuItem) {
    const openMenuContext = OpenMenuContextMemory.getInstance().context!;
    const sourceAfter = item.buildSourceAfter(openMenuContext);
    const changedBlockIds = findChangedBlockIds(openMenuContext.graph, sourceAfter);
    const brightBlockIds = new Set([...openMenuContext.selectedIds, ...changedBlockIds]);
    for (const nodeEl of diagramBox.querySelectorAll('g.node')) {
        const nodeId = getNodeId(nodeEl);
        const isBright = brightBlockIds.has(nodeId);
        if (!isBright)
            nodeEl.classList.add('menu-dimmed');
    }
}

// Show the item picture beside the menu and dim the blocks the action leaves alone.
export function applyMenuHover(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-menu-action]');
    if (!button) {
        clearMenuHover();
        return;
    }
    const item = findMenuItemOfAction(button.dataset.menuAction);
    actionMenuPicture.innerHTML = getActionMenuPictures()[item.action];
    setPictureBoxBesideMenu(button);
    actionMenuPicture.hidden = false;
    addDimmingToBlocksTheItemLeavesAlone(item);
}
