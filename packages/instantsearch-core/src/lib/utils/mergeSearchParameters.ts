import algoliasearchHelper from 'algoliasearch-helper';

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

    const numericRefinementsMerged = {
      ...left.numericRefinements,
      ...numericRefinements,
    };

    const nextParameters = {
      hierarchicalFacetsRefinements: {
        ...left.hierarchicalFacetsRefinements,
        ...hierarchicalFacetsRefinements,
      },
      hierarchicalFacets: hierarchicalFacetsMerged,
      ...(tags !== left.tagRefinements ? { tagRefinements: tags } : {}),
      numericRefinements: numericRefinementsMerged,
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
    };

    // Merging the managed refinements first can create a conflict with the
    // raw filters carried by `right` that validating against `left` alone
    // would miss.
    const rawFilters = rest as {
      tagFilters?: string;
      numericFilters?: string;
    };
    if (rawFilters.tagFilters || rawFilters.numericFilters) {
      const leftFilters = left as unknown as {
        tagFilters?: string;
        numericFilters?: string;
      };
      const error = algoliasearchHelper.SearchParameters.validate(
        {
          tagFilters: leftFilters.tagFilters,
          tagRefinements: tags,
          numericFilters: leftFilters.numericFilters,
          numericRefinements: numericRefinementsMerged,
        } as SearchParameters,
        nextParameters
      );
      if (error) {
        throw error;
      }
    }

    return left.setQueryParameters(nextParameters);
  });
