// The pictures of the inspector action buttons, drawn after the user's mockups on a 48 x 40 field.
// Blue: the selected block. Green: new. Red: removed. Black: kept. inspector-markup.ts holds the colors.

// const ARROW_BETWEEN_BLOCKS = '<path d="M9.5 11V28M7 25l2.5 3.5L12 25"/>';
const REMOVED_ARROW_BETWEEN_BLOCKS = '<path class="removed" d="M9.5 11V28M7 25l2.5 3.5L12 25"/>';
const CROSSED_ARROW = `${REMOVED_ARROW_BETWEEN_BLOCKS}<path class="cross" d="M6 16l7 7M13 16l-7 7"/>`;
const PLUS = '<path class="plus" d="M19.5 15.5v7M16 19h7"/>';

const SELECTED_TOP_BLOCK = '<rect class="selected" x="2" y="2" width="15" height="9" rx="2"/><rect x="2" y="29" width="15" height="9" rx="2"/>';
const SELECTED_BOTTOM_BLOCK = '<rect x="2" y="2" width="15" height="9" rx="2"/><rect class="selected" x="2" y="29" width="15" height="9" rx="2"/>';

const NEW_STATIC_BLOCK = '<path class="new" d="M17 6.5H36.5V14M34 11l2.5 3 2.5-3"/><rect class="new" x="28" y="15" width="17" height="10" rx="2"/>';
const RETURN_FROM_STATIC_BLOCK = '<path class="new" d="M36.5 25V33.5H18M21 31l-3 2.5 3 2.5"/>';

const NEW_DECISION = '<path class="new" d="M17 6.5H35V10"/><path class="decision new" d="M35 10l7 6-7 6-7-6z"/><path class="new" d="M28 16H26V25M42 16H44V25"/>';
const NEW_CHOICES = `${NEW_DECISION}<rect class="new" x="21" y="26" width="10" height="6" rx="1.5"/><rect class="new" x="37" y="26" width="10" height="6" rx="1.5"/>`;
const NEW_LEADING_CHOICE = '<path class="new" d="M17 6.5H35V10"/><path class="decision new" d="M35 10l7 6-7 6-7-6z"/><path class="new" d="M28 16H26V24"/><rect class="new" x="21" y="25" width="10" height="6" rx="1.5"/>';
const RETURN_PATH_FROM_CHOICE = 'M26 32V34.5H18M21 32l-3 2.5 3 2.5';
// The old destination hangs on the new choice.
const OLD_DESTINATION_AFTER_CHOICE = `<path class="joined new" d="${RETURN_PATH_FROM_CHOICE}"/>`;
const RETURN_FROM_LEADING_CHOICE = `<path class="new" d="${RETURN_PATH_FROM_CHOICE}"/>`;

// A left footprint on a 5 x 10 field: three toes and a sole.
const FOOTPRINT = '<circle cx="3.9" cy="1.2" r="1.1"/><circle cx="2" cy="1.1" r="0.75"/><circle cx="0.7" cy="2.2" r="0.65"/><path d="M0.6 4.3C0.6 3 4.9 3 4.9 4.3C4.9 5.7 3.9 6.1 3.9 7.1C3.9 7.9 4.3 8.3 3.9 9.1C3.3 10.1 1.7 10.1 1.3 9.1C1 8.3 1.7 7.5 1.5 6.5C1.3 5.7 0.6 5.3 0.6 4.3Z"/>';

export const ACTION_ICONS: Record<string, string> = {
    // 'remove': `<rect x="2" y="2" width="15" height="9" rx="2"/><rect x="2" y="29" width="15" height="9" rx="2"/><rect class="selected" x="29" y="15" width="16" height="10" rx="2"/><path class="cross new" d="M17 6.5H37V15M37 25V33.5H18"/><path class="joined new" d="M9.5 11V28M7 25l2.5 3.5L12 25"/><path class="joined plus" d="M19.5 15.5v7M16 19h7"/><path class="cross" d="M30 11l14 18M44 11L30 29"/>`,
    'remove': '<rect x="6" y="1" width="18" height="7" rx="2"/><path class="removed" d="M15 8V17M12.5 14.5L15 17l2.5-2.5M15 25.5V32M12.5 29.5L15 32l2.5-2.5"/><rect class="selected" x="6" y="18.5" width="18" height="7" rx="2"/><rect x="6" y="32" width="18" height="7" rx="2"/><path class="new" d="M24 4.5H39V35.5H25M28 32.5l-3 3 3 3"/><path class="cross" d="M10 19l10 6M20 19l-10 6"/>',
    // 'remove-disconnect-child': '<rect x="14" y="1" width="20" height="7" rx="2"/><path class="removed" d="M24 8V17M21.5 14.5L24 17l2.5-2.5"/><rect class="selected" x="14" y="18.5" width="20" height="7" rx="2"/><path class="removed" d="M24 25.5V27M24 30.5V32M21.5 29.5L24 32l2.5-2.5"/><rect x="14" y="32" width="20" height="7" rx="2"/><path class="cross" d="M19 19l10 6M29 19l-10 6M19 30.5l10-3.5"/>',
    // A short dashed stub and a cut mark end the arrow: a clear gap leaves the child alone.
    'remove-disconnect-child': '<rect x="17.5" y="0.5" width="14" height="6" rx="2"/><path class="removed" d="M24.5 8V10.5M22.5 8.5l2 2 2-2"/><rect class="selected" x="17" y="12" width="15" height="8" rx="2"/><path class="cross" d="M22.5 14l4 4M26.5 14l-4 4"/><path class="removed dashed" d="M24.5 21.5V25"/><path class="cut removed" d="M21.5 28.5l6-2"/><rect x="17.5" y="33.5" width="14" height="6" rx="2"/>',
    // The user's picture "Swap nodes": A above B, a double arrow, then B above A.
    'swap-nodes': '<path d="M8.5 1V6M6 3.5L8.5 6 11 3.5M8.5 16V24M6 21.5L8.5 24l2.5-2.5M8.5 34V39M6 36.5L8.5 39l2.5-2.5"/><path class="dashed" d="M39.5 1V6M37 3.5L39.5 6 42 3.5M39.5 34V39M37 36.5L39.5 39l2.5-2.5"/><path class="new" d="M39.5 16V24M37 21.5L39.5 24l2.5-2.5"/><path class="joined" d="M19 17.5H28M25.5 15l2.5 2.5-2.5 2.5M19 23.5H28M25.5 21l2.5 2.5-2.5 2.5"/><rect class="selected" x="2" y="7" width="13" height="9" rx="2"/><rect class="selected" x="2" y="25" width="13" height="9" rx="2"/><rect class="selected" x="33" y="7" width="13" height="9" rx="2"/><rect class="selected" x="33" y="25" width="13" height="9" rx="2"/><text x="8.5" y="14.4">A</text><text x="8.5" y="32.4">B</text><text x="39.5" y="14.4">B</text><text x="39.5" y="32.4">A</text>',
    'link-nodes': '<rect class="selected" x="12" y="2" width="20" height="9" rx="2"/><rect class="selected" x="12" y="29" width="20" height="9" rx="2"/><path class="new" d="M22 11V27M19 23.5l3 3.5 3-3.5"/><path class="plus" d="M35 20h9M39.5 15.5v9"/>',
    // The arrow to the right is the old arrow out of the first block.
    'link-nodes-replace': '<rect class="selected" x="12" y="2" width="20" height="9" rx="2"/><rect class="selected" x="12" y="29" width="20" height="9" rx="2"/><path class="new" d="M22 11V27M19 23.5l3 3.5 3-3.5"/><path class="removed" d="M32 6.5H41V17M38.5 14.5L41 17l2.5-2.5"/><path class="cross" d="M37 20l8 8M45 20l-8 8"/>',
    // The user's picture "Detach": the chain A, B, C, a double arrow, then A to C and B beside it.
    'detach-node': '<rect x="2" y="1" width="12" height="8" rx="2"/><path d="M8 9V16M6 14l2 2 2-2M8 24V31M6 29l2 2 2-2"/><rect class="selected" x="2" y="16" width="12" height="8" rx="2"/><rect x="2" y="31" width="12" height="8" rx="2"/><path class="joined" d="M18 17.5H25M23 15.5l2 2-2 2M18 22.5H25M23 20.5l2 2-2 2"/><rect x="28" y="1" width="11" height="8" rx="2"/><path d="M31 9V31M29 29l2 2 2-2"/><rect class="joined" x="35" y="16" width="11" height="8" rx="2"/><path class="dashed" d="M41 24V27.5H36.5V31"/><path d="M34.5 29l2 2 2-2"/><rect x="28" y="31" width="11" height="8" rx="2"/>',
    // The user's picture "Merge": B beside the arrow from A to C, a double arrow, then the chain A, B, C.
    'merge-node': '<path d="M7 0V5M5 3l2 2 2-2M5 12V31M3 29l2 2 2-2"/><rect x="2" y="5" width="11" height="7" rx="2"/><rect class="selected" x="9" y="17" width="11" height="8" rx="2"/><path class="dashed" d="M15 25V28H9.5V31"/><path d="M7.5 29l2 2 2-2"/><rect x="2" y="31" width="11" height="7" rx="2"/><path class="joined" d="M23 18H30M28 16l2 2-2 2M23 23H30M28 21l2 2-2 2"/><path d="M40 0V5M38 3l2 2 2-2M40 12V17M38 15l2 2 2-2M40 24V31M38 29l2 2 2-2"/><rect x="34" y="5" width="12" height="7" rx="2"/><rect class="joined" x="34" y="17" width="12" height="7" rx="2"/><rect x="34" y="31" width="12" height="7" rx="2"/>',
    'walk-back':`<rect x="12" y="2" width="17" height="9" rx="2"/><path d="M20.5 11V28M18 25l2.5 3.5L23 25"/><rect class="selected" x="12" y="29" width="17" height="9" rx="2"/><path class="selected" d="M31 33.5H40V28M40 12V6.5H32M35.5 3L32 6.5l3.5 3.5"/><g class="feet"><g transform="translate(34.5 17.5)">${FOOTPRINT}</g><g transform="translate(45.5 12.5) scale(-1 1)">${FOOTPRINT}</g></g>`,
    'add-choice': '<path class="decision selected" d="M24 2l10 8-10 8-10-8z"/><path d="M14 10H8.5V26M6 23l2.5 3 2.5-3"/><rect x="2" y="28" width="14" height="9" rx="2"/><path class="new" d="M34 10H39.5V26M37 23l2.5 3 2.5-3"/><rect class="new" x="32" y="28" width="14" height="9" rx="2"/><path class="plus" d="M28 19.5v8M24 23.5h8"/>',
    // 'remove-choices': '<path class="decision selected" d="M24 2l9 7-9 7-9-7z"/><path class="new" d="M15 9H9.5V17M33 9H38.5V17M9.5 25V30M38.5 25V30"/><rect class="new" x="3" y="17" width="13" height="8" rx="1.5"/><rect class="new" x="32" y="17" width="13" height="8" rx="1.5"/><rect x="3" y="30" width="13" height="8" rx="1.5"/><rect x="32" y="30" width="13" height="8" rx="1.5"/><path class="cross" d="M4 15l11 12M15 15L4 27M33 15l11 12M44 15L33 27"/>',
    'remove-choices': '<path class="decision selected" d="M24 2l9 7-9 7-9-7z"/><path class="removed dashed" d="M15 9H9.5V17M33 9H38.5V17M9.5 25V30M38.5 25V30"/><rect class="removed dashed" x="3" y="17" width="13" height="8" rx="1.5"/><rect class="removed dashed" x="32" y="17" width="13" height="8" rx="1.5"/><rect x="3" y="30" width="13" height="8" rx="1.5"/><rect x="32" y="30" width="13" height="8" rx="1.5"/><path class="cross" d="M4 15l11 12M15 15L4 27M33 15l11 12M44 15L33 27"/>',
    // The user's picture "Remove choice": the left choice is crossed out, the block under it stays with no arrow into it.
    'remove-choice': '<path class="decision joined" d="M24 1l7 5-7 5-7-5z"/><path class="removed dashed" d="M17 6H10V13M8 10.5l2 2.5 2-2.5"/><rect class="removed" x="3" y="13.5" width="14" height="9" rx="2"/><path class="removed" stroke-width="0.7" d="M4 19l5-5M6 22l8-8M11 22l5-5"/><path class="light-cross" d="M3 12l14 12M17 12L3 24"/><rect x="3" y="30" width="14" height="8" rx="2"/><path d="M31 6H38V13M36 10.5l2 2.5 2-2.5M38 22.5V29.5M36 27l2 2.5 2-2.5"/><rect x="31" y="13.5" width="14" height="9" rx="2"/><rect x="31" y="30" width="14" height="8" rx="2"/>',
    'add-static-after': `${SELECTED_TOP_BLOCK}${CROSSED_ARROW}${PLUS}${NEW_STATIC_BLOCK}`,
    'insert-static-after': `${SELECTED_TOP_BLOCK}${CROSSED_ARROW}${PLUS}${NEW_STATIC_BLOCK}${RETURN_FROM_STATIC_BLOCK}`,
    'insert-static-before': `${SELECTED_BOTTOM_BLOCK}${CROSSED_ARROW}${PLUS}${NEW_STATIC_BLOCK}${RETURN_FROM_STATIC_BLOCK}`,
    'add-decision-after': `${SELECTED_TOP_BLOCK}${CROSSED_ARROW}${PLUS}${NEW_CHOICES}`,
    'insert-decision-after': `${SELECTED_TOP_BLOCK}${CROSSED_ARROW}${PLUS}${NEW_CHOICES}${OLD_DESTINATION_AFTER_CHOICE}`,
    'insert-decision-before': `${SELECTED_BOTTOM_BLOCK}${CROSSED_ARROW}${PLUS}${NEW_LEADING_CHOICE}${RETURN_FROM_LEADING_CHOICE}`,
};
