import { searchClearBtn, searchCounter, searchInput, searchNextBtn, searchPreviousBtn } from '../../app/dom.ts';

export function updateSearchControls(matchCount: number, searchIndex: number) {
    const hasText = searchInput.value !== '';
    const hasSeveralMatches = matchCount > 1;
    const current = matchCount === 0 ? 0 : searchIndex + 1;
    searchClearBtn.hidden = !hasText;
    searchCounter.hidden = !hasText;
    searchPreviousBtn.hidden = !hasSeveralMatches;
    searchNextBtn.hidden = !hasSeveralMatches;
    searchCounter.textContent = `${current} / ${matchCount}`;
}
