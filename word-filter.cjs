const confusables = new Map([
        ["а", "a"],
        ["ɑ", "a"],
        ["α", "a"],
        ["е", "e"],
        ["ε", "e"],
        ["і", "i"],
        ["ı", "i"],
        ["ι", "i"],
        ["о", "o"],
        ["ο", "o"],
        ["р", "p"],
        ["с", "c"],
        ["х", "x"],
        ["у", "y"],
        ["ɡ", "g"],
]);

const leetspeak = new Map([
        ["0", "o"],
        ["1", "i"],
        ["!", "i"],
        ["|", "i"],
        ["3", "e"],
        ["€", "e"],
        ["4", "a"],
        ["@", "a"],
        ["5", "s"],
        ["$", "s"],
        ["6", "g"],
        ["9", "g"],
]);

const filteredWordPatterns = [
        /(^|[^\p{L}\p{N}])n[^\p{L}\p{N}]*i[^\p{L}\p{N}]*g(?:[^\p{L}\p{N}]*g)+[^\p{L}\p{N}]*a(?:[^\p{L}\p{N}]*s)?(?=$|[^\p{L}\p{N}])/giu,
        /(^|[^\p{L}\p{N}])n[^\p{L}\p{N}]*i[^\p{L}\p{N}]*g(?:[^\p{L}\p{N}]*g)+[^\p{L}\p{N}]*e+[^\p{L}\p{N}]*r+(?:[^\p{L}\p{N}]*(?:s|ing))?(?=$|[^\p{L}\p{N}])/giu,
];

function normalizeWithSourceOffsets(input) {
        let normalized = "";
        const sourceOffsets = [];
        let sourceOffset = 0;

        for (const sourceCharacter of input) {
                const sourceStart = sourceOffset;
                sourceOffset += sourceCharacter.length;
                const mappedCharacter =
                        confusables.get(sourceCharacter.toLowerCase()) ??
                        leetspeak.get(sourceCharacter) ??
                        sourceCharacter;
                const normalizedCharacter = mappedCharacter
                        .normalize("NFKD")
                        .toLowerCase();

                for (const character of normalizedCharacter) {
                        normalized += character;
                        for (let unit = 0; unit < character.length; unit++) {
                                sourceOffsets.push({
                                        start: sourceStart,
                                        end: sourceOffset,
                                });
                        }
                }
        }

        return { normalized, sourceOffsets };
}

function findFilteredRanges(input) {
        const { normalized, sourceOffsets } = normalizeWithSourceOffsets(input);
        const ranges = [];

        filteredWordPatterns.forEach((pattern) => {
                pattern.lastIndex = 0;
                let match;
                while ((match = pattern.exec(normalized)) !== null) {
                        const leadingBoundaryLength = match[1].length;
                        const normalizedStart = match.index + leadingBoundaryLength;
                        const normalizedEnd = match.index + match[0].length;
                        const firstOffset = sourceOffsets[normalizedStart];
                        const lastOffset = sourceOffsets[normalizedEnd - 1];
                        if (firstOffset && lastOffset) {
                                ranges.push({
                                        start: firstOffset.start,
                                        end: lastOffset.end,
                                });
                        }
                        if (match[0].length === 0) pattern.lastIndex++;
                }
        });

        return ranges
                .sort((left, right) => left.start - right.start || left.end - right.end)
                .filter(
                        (range, index, sorted) =>
                                index === 0 || range.start >= sorted[index - 1].end,
                );
}

function filterChatWords(input) {
        if (typeof input !== "string" || !input) return input;
        const ranges = findFilteredRanges(input);
        let output = input;
        for (let index = ranges.length - 1; index >= 0; index--) {
                const { start, end } = ranges[index];
                output = output.slice(0, start) + "[ Filtered by BonziWORLD Avalon Revived ]" + output.slice(end);
        }
        return output;
}

module.exports = { filterChatWords };
