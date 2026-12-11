import algoliasearchHelper from 'algoliasearch-helper';

import { isUserTokenSet } from '../isUserTokenSet';
import { removeRecommendedForYouWithoutUserToken } from '../removeRecommendedForYouWithoutUserToken';

describe('isUserTokenSet', () => {
  it('accepts a non-empty string', () => {
    expect(isUserTokenSet('user-1')).toBe(true);
    expect(isUserTokenSet('anonymous-uuid')).toBe(true);
  });

  it('rejects a missing, empty or non-string token', () => {
    expect(isUserTokenSet(undefined)).toBe(false);
    expect(isUserTokenSet(null)).toBe(false);
    expect(isUserTokenSet('')).toBe(false);
    expect(isUserTokenSet(1)).toBe(false);
  });
});

describe('removeRecommendedForYouWithoutUserToken', () => {
  it('returns the same parameters when nothing is held back', () => {
    const recommendParameters = new algoliasearchHelper.RecommendParameters()
      .addTrendingItems({ $$id: 1 })
      .addRecommendedForYou({
        $$id: 2,
        queryParameters: { userToken: 'user-1' },
      });

    expect(removeRecommendedForYouWithoutUserToken(recommendParameters)).toBe(
      recommendParameters
    );
  });

  it('removes only the recommended-for-you queries without a token', () => {
    const recommendParameters = new algoliasearchHelper.RecommendParameters()
      .addTrendingItems({ $$id: 1 })
      .addRecommendedForYou({ $$id: 2 })
      .addRecommendedForYou({ $$id: 3, queryParameters: { userToken: '' } })
      .addRecommendedForYou({
        $$id: 4,
        queryParameters: { userToken: 'user-1' },
      });

    expect(
      removeRecommendedForYouWithoutUserToken(recommendParameters).params
    ).toEqual([
      { $$id: 1, model: 'trending-items' },
      {
        $$id: 4,
        model: 'recommended-for-you',
        queryParameters: { userToken: 'user-1' },
      },
    ]);
  });

  it('does not mutate the given parameters', () => {
    const recommendParameters =
      new algoliasearchHelper.RecommendParameters().addRecommendedForYou({
        $$id: 1,
      });

    removeRecommendedForYouWithoutUserToken(recommendParameters);

    expect(recommendParameters.params).toHaveLength(1);
  });
});
