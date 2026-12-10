import { addStandaloneDecisionBlock, addStandaloneStaticBlock } from '../../actions/edit/editorAddStandalone.ts';
import { executeInspectorAction } from '../../actions/edit/editorInspectorActions.ts';
import { addLeadingStaticBlock, insertDecisionWithTwoChoicesBefore } from '../../actions/edit/editorInsertBefore.ts';
import { buildSourceWithNodesLinked } from '../../actions/edit/editorConnect.ts';
// import { findDetachMove, findMergeMove } from '../../actions/edit/editorDetachMerge.ts';
import { findMergeMove } from '../../actions/edit/editorDetachMerge.ts';
import { addArrowBetweenSelectedNodes,moveArrowOfSelectedNodes, applySwapToSelectedNodes } from '../../actions/edit/editorMultiNodeArrows.ts';
import { getState } from '../../app/state.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';
import { buildChoiceRemovedSource } from '../../model/sourceEditRemoveBlock.ts';
import { buildChoicesRemovedSource } from '../../model/sourceEditRemoveChoices.ts';
import { buildChoiceAddedSource, buildDecisionInsertedAfterSource, buildStaticAddedAfterSource, buildStaticInsertedAfterSource } from '../../model/sourceEditInsertAfter.ts';
import { buildDecisionInsertedBeforeSource, buildDecisionWithTwoChoicesInsertedBeforeSource, buildLeadingStaticAddedSource, buildStaticInsertedBeforeSource } from '../../model/sourceEditInsertBefore.ts';
import { buildSourceWithNodesDisconnected } from '../../model/sourceEditDisconnect.ts';
import { buildSourceWithNodesSwapped } from '../../model/sourceEditSwap.ts';
import { addStandaloneBlockInView, removeAndConnectSelection, removeAndDisconnectSelection } from './viewportMenuActions.ts';
import { convertSelectedBlockToLeadingBlock } from '../../actions/edit/editorConvertToLeading.ts';
import { buildBlockConvertedToLeadingSource } from '../../model/sourceEditConvertToLeading.ts';
import { createArrowMovableCheck, isBlockConvertibleToLeading, isOneNodeOfKind,isPairNotLinked, isPairOfBlocksThatSwapChangesText, isRemovableSelection } from './viewportMenuConditions.ts';
import type { MenuItem } from './viewportMenuConditions.ts';
import { buildSourceAfterArrowMove, buildSourceAfterNoChange, buildSourceAfterOneBlock, buildSourceAfterRemoveAndDelink } from './viewportMenuSourceAfter.ts';

// The menu items in display order. "Add decision after" is left out: it repeats "Insert Decision After".
export function getMenuItems(): MenuItem[] {
    return [...getInsertAndChoiceMenuItems(), ...getRemoveAndMoveMenuItems(), ...getAddMenuItems()];
}

function getInsertAndChoiceMenuItems(): MenuItem[] {
    return [
        { text: 'Insert Decision Before', action: 'insert-decision-before-two-choices', isShown: isOneNodeOfKind('question', 'block'), run: insertDecisionWithTwoChoicesBefore, buildSourceAfter: buildSourceAfterOneBlock(buildDecisionWithTwoChoicesInsertedBeforeSource) },
        { text: 'Insert Decision & Leading Choice Before', action: 'insert-decision-before', isShown: isOneNodeOfKind('question', 'block'), run: () => executeInspectorAction('insert-decision-before'), buildSourceAfter: buildSourceAfterOneBlock(buildDecisionInsertedBeforeSource) },
        { text: 'Insert Decision After', action: 'insert-decision-after', isShown: isOneNodeOfKind('block', 'choice'), run: () => executeInspectorAction('insert-decision-after'), buildSourceAfter: (context) => buildDecisionInsertedAfterSource(context.graph, context.selectedIds[0], isViewLimitingEdits(getState().filteredRouteView)) },
        { text: 'Insert Block Before', action: 'insert-static-before', isShown: isOneNodeOfKind('question', 'block'), run: () => executeInspectorAction('insert-static-before'), buildSourceAfter: buildSourceAfterOneBlock(buildStaticInsertedBeforeSource) },
        { text: 'Add Leading Block', action: 'add-leading-static', isShown: isOneNodeOfKind('question', 'block'), run: addLeadingStaticBlock, buildSourceAfter: buildSourceAfterOneBlock(buildLeadingStaticAddedSource) },
        { text: 'Convert to Leading Block', action: 'convert-to-leading-static', isShown: isBlockConvertibleToLeading, run: convertSelectedBlockToLeadingBlock, buildSourceAfter: buildSourceAfterOneBlock(buildBlockConvertedToLeadingSource) },
        { text: 'Insert Block After', action: 'insert-static-after', isShown: isOneNodeOfKind('block', 'choice'), run: () => executeInspectorAction('insert-static-after'), buildSourceAfter: buildSourceAfterOneBlock(buildStaticInsertedAfterSource) },
        { text: 'Add Choice', action: 'add-choice', isShown: isOneNodeOfKind('question'), run: () => executeInspectorAction('add-choice'), buildSourceAfter: buildSourceAfterOneBlock(buildChoiceAddedSource) },
        { text: 'Remove Choice', action: 'remove-choice', isShown: isOneNodeOfKind('choice'), run: () => executeInspectorAction('remove-choice'), buildSourceAfter: buildSourceAfterOneBlock(buildChoiceRemovedSource) },
        { text: 'Remove Choices', action: 'remove-choices', isShown: isOneNodeOfKind('question'), run: () => executeInspectorAction('remove-choices'), buildSourceAfter: buildSourceAfterOneBlock(buildChoicesRemovedSource) },
    ];
}

function getRemoveAndMoveMenuItems(): MenuItem[] {
    return [
        { text: 'Remove and disconnect', action: 'remove-disconnect-child', isShown: isRemovableSelection, run: removeAndDisconnectSelection, buildSourceAfter: (context) => buildSourceWithNodesDisconnected(context.graph, context.selectedIds) },
        { text: 'Remove & delink', action: 'remove', isShown: isRemovableSelection, run: removeAndConnectSelection, buildSourceAfter: buildSourceAfterRemoveAndDelink },
        { text: 'Swap', action: 'swap-nodes', isShown: isPairOfBlocksThatSwapChangesText, run: applySwapToSelectedNodes, buildSourceAfter: (context) => buildSourceWithNodesSwapped(context.graph, context.selectedIds[0], context.selectedIds[1]) },
        // 'Convert to Leading Block' replaces 'Split Off'.
        // { text: 'Split Off', action: 'detach-node', isShown: createArrowMovableCheck(findDetachMove), run: () => moveArrowOfSelectedNodes(findDetachMove), buildSourceAfter: buildSourceAfterArrowMove(findDetachMove) },
        { text: 'Splice Between', action: 'merge-node', isShown: createArrowMovableCheck(findMergeMove), run: () => moveArrowOfSelectedNodes(findMergeMove), buildSourceAfter: buildSourceAfterArrowMove(findMergeMove) },
        { text: 'Link', action: 'link-nodes', isShown: isPairNotLinked, run: addArrowBetweenSelectedNodes, buildSourceAfter: (context) => buildSourceWithNodesLinked(context.graph, context.selectedIds[0], context.selectedIds[1]) },
    ];
}

function getAddMenuItems(): MenuItem[] {
    return [
        { text: 'Add Block After', action: 'add-static-after', isShown: isOneNodeOfKind('choice'), run: () => executeInspectorAction('add-static-after'), buildSourceAfter: buildSourceAfterOneBlock(buildStaticAddedAfterSource) },
        // The action keys of the last two are the keys of their pictures.
        { text: 'Add Decision Block', action: 'add-standalone-decision', isShown: () => true, run: () => addStandaloneBlockInView(addStandaloneDecisionBlock), buildSourceAfter: buildSourceAfterNoChange },
        { text: 'Add Static Block', action: 'add-standalone-static', isShown: () => true, run: () => addStandaloneBlockInView(addStandaloneStaticBlock), buildSourceAfter: buildSourceAfterNoChange },
    ];
}
