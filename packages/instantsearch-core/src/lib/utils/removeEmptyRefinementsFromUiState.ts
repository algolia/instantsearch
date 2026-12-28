import type { IndexUiState } from '../../types';

export type RefinementStateKey =
  | 'hierarchicalMenu'
  | 'menu'
  | 'numericMenu'
  | 'ratingMenu'
  | 'refinementList';

export function removeEmptyRefinementsFromUiState(
  indexUiState: IndexUiState,
  attribute: string,
  stateKey: RefinementStateKey,
  isEmpty: (value: unknown) => boolean
): IndexUiState {
  const refinements = (indexUiState as Record<string, Record<string, unknown>>)[
    stateKey
  ];
  if (!refinements) {
    return indexUiState;
  }

  if (isEmpty(refinements[attribute])) {
    delete refinements[attribute];
  }

  if (Object.keys(refinements).length === 0) {
    delete (indexUiState as Record<string, unknown>)[stateKey];
  }

  return indexUiState;
}
