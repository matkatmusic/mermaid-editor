import { test } from 'node:test';
import { getLevelSource,assertFails } from './printPathTestHelpers.ts';

function assertRefusesPathNumberWithoutHexPrefix() {
    assertFails(['--path', '01'], /Bad path number "01"/);
}
test('test_print_path_refuses_a_path_number_without_0x', assertRefusesPathNumberWithoutHexPrefix);

function assertRefusesPathNumberWithWrongDigitCount() {
    assertFails(['--path', '0x001'], /write 0x and 2 hex digits/);
}
test('test_print_path_refuses_a_path_number_with_the_wrong_count_of_digits', assertRefusesPathNumberWithWrongDigitCount);

function assertRefusesDigitWithNoChoice() {
    assertFails(['--path', '0x02'], /digit 2 is 2, and the largest is 1/);
}
test('test_print_path_refuses_a_digit_with_no_choice', assertRefusesDigitWithNoChoice);

function assertRefusesUnknownBlock() {
    assertFails(['--path', '0x00', '--to', 'B_MISSING'], /Unknown block B_MISSING/);
}
test('test_print_path_refuses_an_unknown_block', assertRefusesUnknownBlock);

function assertRefusesBlockNotOnPath() {
    assertFails(['--path', '0x01', '--to', 'B_YES'], /Block B_YES is not on path 0x01/);
}
test('test_print_path_refuses_a_block_that_is_not_on_the_path', assertRefusesBlockNotOnPath);

function assertRefusesDiagramWithErrors() {
    assertFails(['--path', '0x00'], /non-compliant prefix/, 'flowchart TD\n  X_Bad["Bad"]');
}
test('test_print_path_refuses_a_diagram_with_errors', assertRefusesDiagramWithErrors);

function assertRefusesFromLevelWhenNoBlockBeforeTargetHasIt() {
    assertFails(['--path', '0x0', '--to', 'B_TOP', '--fromLevel', '1'], /No block of level 1 or a larger number is before B_TOP on path 0x0/, getLevelSource());
}
test('test_print_path_refuses_from_level_when_no_block_before_the_target_has_it', assertRefusesFromLevelWhenNoBlockBeforeTargetHasIt);

function assertRefusesFromLevelWithoutTo() {
    // "error: " first: the error report also quotes source lines, and one of them holds the usage text.
    assertFails(['--path', '0x0', '--fromLevel', '3'], /error: Usage: bun printPath\.ts/, getLevelSource());
}
test('test_print_path_refuses_from_level_without_to', assertRefusesFromLevelWithoutTo);

function assertRefusesFromLevelOutsideOneToFive() {
    assertFails(['--path', '0x0', '--to', 'B_TARGET', '--fromLevel', '6'], /error: Usage: bun printPath\.ts/, getLevelSource());
}
test('test_print_path_refuses_a_from_level_outside_1_to_5', assertRefusesFromLevelOutsideOneToFive);

function assertShowsUsageWithoutPathNumber() {
    assertFails([], /Usage: bun printPath\.ts/);
}
test('test_print_path_without_a_path_number_shows_how_to_use_it', assertShowsUsageWithoutPathNumber);
