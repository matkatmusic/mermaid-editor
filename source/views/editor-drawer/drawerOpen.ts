import { drawer } from '../../app/dom.ts';
import { updateNodeInspectorPosition } from '../inspector/nodeInspectorFocus.ts';

export function setDrawerOpen(open: boolean) {
    drawer.classList.toggle('closed', !open);
    updateNodeInspectorPosition();
}
