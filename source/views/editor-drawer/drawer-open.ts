import { drawer } from '../../app/dom.ts';
import { updateNodeInspectorPosition } from '../inspector/node-inspector-focus.ts';

export function setDrawerOpen(open: boolean) {
    drawer.classList.toggle('closed', !open);
    updateNodeInspectorPosition();
}
