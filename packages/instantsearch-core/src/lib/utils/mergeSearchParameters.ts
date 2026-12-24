import { uniq } from './uniq';

import type { SearchParameters } from 'algoliasearch-helper';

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

    const tags = uniq((left.tagRefinements || []).concat(tagRefinements || []));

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
      ([] as any).concat(left.ruleContexts, ruleContexts).filter(Boolean)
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
      tagRefinements: tags,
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
      disjunctiveFacets: uniq(
        (left.disjunctiveFacets || []).concat(disjunctiveFacets || [])
      ),
      ...(ruleContextsMerged.length > 0
        ? { ruleContexts: ruleContextsMerged }
        : {}),
      facets: uniq((left.facets || []).concat(facets || [])),
    };

    const rawFilters = rest as {
      tagFilters?: string;
      numericFilters?: string;
    };
    if (rawFilters.tagFilters || rawFilters.numericFilters) {
      return left.setQueryParameters(nextParameters).setQueryParameters(rest);
    }

    return left.setQueryParameters({ ...nextParameters, ...rest });
  });
