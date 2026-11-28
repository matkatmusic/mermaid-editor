export function countCommonStartCharacters(first: string, second: string) {
    let count = 0;
    while (count < first.length) {
        if (first[count] !== second[count])
            break;
        count++;
    }
    return count;
}

export function countCommonEndCharacters(first: string, second: string) {
    let count = 0;
    while (count < first.length) {
        if (first[first.length - 1 - count] !== second[second.length - 1 - count])
            break;
        count++;
    }
    return count;
}
