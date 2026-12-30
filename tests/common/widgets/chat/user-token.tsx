import { createInsights, createSearchClient } from '@instantsearch/mocks';
import { wait } from '@instantsearch/testutils';
import userEvent from '@testing-library/user-event';

import { openChat } from './utils';

import type { ChatWidgetSetup } from '.';
import type { Act, TestOptions } from '../../common';

async function sendMessage(act: Act, text: string) {
  userEvent.type(document.querySelector('.ais-ChatPrompt-textarea')!, text);

  await act(async () => {
    await wait(0);
  });

  userEvent.click(document.querySelector('.ais-ChatPrompt-submit')!);

  await act(async () => {
    await wait(0);
    await wait(0);
  });
}

export function createUserTokenTests(
  setup: ChatWidgetSetup,
  { act }: Required<TestOptions>
) {
  describe('userToken', () => {
    const originalFetch = global.fetch;
    let fetchMock: jest.Mock;

    beforeEach(() => {
      fetchMock = jest.fn(() =>
        Promise.resolve(
          new Response(`data: {"type":"finish"}\n\ndata: [DONE]`, {
            headers: { 'Content-Type': 'text/event-stream' },
          })
        )
      );
      global.fetch = fetchMock as unknown as typeof fetch;
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    function getBody(callIndex: number) {
      return JSON.parse(fetchMock.mock.calls[callIndex][1].body as string);
    }

    test('sends the userToken for the agent index on each send', async () => {
      const { insightsClient } = createInsights();
      const widgetParams = {
        agentId: 'agentId',
        agentIndexName: 'products',
        persistence: false,
      };

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
          insights: {
            insightsClient,
            insightsInitParams: { userToken: 'user-a' },
          },
        },
        widgetParams: {
          javascript: widgetParams,
          react: widgetParams,
          vue: widgetParams,
        },
      });

      await openChat(act);
      await sendMessage(act, 'hello');

      insightsClient('setUserToken', 'user-b');
      await sendMessage(act, 'follow-up');

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(getBody(0).algolia).toEqual({
        searchParameters: { products: { userToken: 'user-a' } },
      });
      expect(getBody(1).algolia).toEqual({
        searchParameters: { products: { userToken: 'user-b' } },
      });
    });

    test('does not send `algolia` without agentIndexName', async () => {
      const { insightsClient } = createInsights();
      const widgetParams = { agentId: 'agentId', persistence: false };

      await setup({
        instantSearchOptions: {
          indexName: 'indexName',
          searchClient: createSearchClient(),
          insights: {
            insightsClient,
            insightsInitParams: { userToken: 'user-a' },
          },
        },
        widgetParams: {
          javascript: widgetParams,
          react: widgetParams,
          vue: widgetParams,
        },
      });

      await openChat(act);
      await sendMessage(act, 'hello');

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(getBody(0)).not.toHaveProperty('algolia');
    });
  });
}
