export function buildFontSizeOptions(selectedSizePx: number) {
    // Smallest size: header button font size. Largest size: 5 px above the first inspector label size.
    const smallestFontSizePx = 11;
    const largestFontSizePx = 18;
    let options = '';
    for (let sizePx = smallestFontSizePx; sizePx <= largestFontSizePx; sizePx += 1) {
        let selected = '';
        if (sizePx === selectedSizePx)
            selected = ' selected';
        options += `<option value="${sizePx}"${selected}>${sizePx}</option>`;
    }
    return options;
}
