import { getHighlightedParts } from './getHighlightedParts';
import { getPropertyByPath } from './getPropertyByPath';

type HighlightedPart = {
  value: string;
  isHighlighted: boolean;
};

const REVERSE = ({ isHighlighted, ...rest }: HighlightedPart) => ({
  ...rest,
  isHighlighted: !isHighlighted,
});

/**
 * Extracts the highlighted or snippet parts of an attribute from a hit, so the
 * JS and React `Highlight`, `Snippet`, `ReverseHighlight` and `ReverseSnippet`
 * helpers don't each repeat the property lookup and reversal.
 */
export function getHighlightedPartsForAttribute({
  hit,
  attribute,
  resultAttribute,
  reversed = false,
}: {
  hit: Record<string, any>;
  attribute: string | string[];
  resultAttribute: '_highlightResult' | '_snippetResult';
  reversed?: boolean;
}): HighlightedPart[][] {
  const property =
    getPropertyByPath(hit[resultAttribute], attribute as string) || [];
  const properties = Array.isArray(property) ? property : [property];

  return properties.map(({ value }) => {
    const parts = getHighlightedParts(value || '');

    return reversed ? parts.map(REVERSE) : parts;
  });
}
