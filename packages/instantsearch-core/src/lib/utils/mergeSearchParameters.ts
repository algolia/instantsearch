import { uniq } from './uniq';

import type { SearchParameters } from 'algoliasearch-helper';

function appendMissing<T>(left: T[], right: T[]): T[] {
  let merged: T[] | undefined;

  right.forEach((item) => {
    if (!(merged ?? left).includes(item)) {
      merged ??= left.slice();
      merged.push(item);
    }
  });

  return merged ?? left;
}

export const mergeSearchParameters = (
  ...parameters: SearchParameters[]
): SearchParameters =>
  parameters.reduce((left, right) => {
    const {
      facets,
      disjunctiveFacets,
      facetsRefinements,
      facetsExcludes,
      disjunctiveFacetsRefinements,
      numericRefinements,
      tagRefinements,
      hierarchicalFacets,
      hierarchicalFacetsRefinements,
      ruleContexts,
      ...rest
    } = right;

    const tags = appendMissing(left.tagRefinements || [], tagRefinements || []);

    const hierarchicalFacetsMerged = hierarchicalFacets.reduce(
      (mergedFacets, facet) => {
        const index = mergedFacets.findIndex((_) => _.name === facet.name);

        if (index === -1) {
          return mergedFacets.concat(facet);
        }

        const nextFacets = mergedFacets.slice();
        nextFacets.splice(index, 1, facet);
        return nextFacets;
      },
      left.hierarchicalFacets || []
    );

    const ruleContextsMerged: string[] = uniq(
      ([] as any)
        .concat(left.ruleContexts)
        .concat(ruleContexts)
        .filter(Boolean) as string[]
    );

    return left.setQueryParameters({
      hierarchicalFacetsRefinements: {
        ...left.hierarchicalFacetsRefinements,
        ...hierarchicalFacetsRefinements,
      },
      hierarchicalFacets: hierarchicalFacetsMerged,
      ...(tags !== left.tagRefinements ? { tagRefinements: tags } : {}),
      numericRefinements: {
        ...left.numericRefinements,
        ...numericRefinements,
      },
      disjunctiveFacetsRefinements: {
        ...left.disjunctiveFacetsRefinements,
        ...disjunctiveFacetsRefinements,
      },
      facetsExcludes: {
        ...left.facetsExcludes,
        ...facetsExcludes,
      },
      facetsRefinements: {
        ...left.facetsRefinements,
        ...facetsRefinements,
      },
      disjunctiveFacets: appendMissing(
        left.disjunctiveFacets || [],
        disjunctiveFacets || []
      ),
      ...(ruleContextsMerged.length > 0
        ? { ruleContexts: ruleContextsMerged }
        : {}),
      facets: appendMissing(left.facets || [], facets || []),
      ...rest,
    });
  });
