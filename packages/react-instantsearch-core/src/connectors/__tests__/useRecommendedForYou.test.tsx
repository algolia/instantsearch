/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { createRecommendSearchClient } from '@instantsearch/mocks/fixtures';
import { createInstantSearchTestWrapper } from '@instantsearch/testutils';
import { renderHook, waitFor } from '@testing-library/react';

import { useRecommendedForYou } from '../useRecommendedForYou';

describe('useRecommendedForYou', () => {
  test('returns the connector render state', async () => {
    const wrapper = createInstantSearchTestWrapper({
      searchClient: createRecommendSearchClient({ minimal: true }),
    });
    const { result } = renderHook(
      () => useRecommendedForYou({ queryParameters: { userToken: 'user-1' } }),
      { wrapper }
    );

    // Initial render state from manual `getWidgetRenderState`
    expect(result.current).toEqual({
      items: [],
      sendEvent: expect.any(Function),
    });

    await waitFor(() => {
      expect(result.current).toEqual({
        sendEvent: expect.any(Function),
        items: expect.arrayContaining([
          { __position: 1, objectID: '1' },
          { __position: 2, objectID: '2' },
        ]),
      });
    });
  });

  test('returns no items and sends no request without a user token', async () => {
    const searchClient = createRecommendSearchClient({ minimal: true });
    const wrapper = createInstantSearchTestWrapper({ searchClient });
    const { result } = renderHook(() => useRecommendedForYou({}), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current).toEqual({
        items: [],
        sendEvent: expect.any(Function),
      });
    });
    expect(searchClient.getRecommendations).not.toHaveBeenCalled();
  });
});
