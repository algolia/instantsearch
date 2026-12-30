/**
 * @jest-environment @instantsearch/testutils/jest-environment-jsdom.ts
 */

import { createRecommendSearchClient } from '@instantsearch/mocks/fixtures';

import { mount, nextTick } from '../../../test/utils';
import InstantSearch from '../InstantSearch';
import RecommendedForYou from '../RecommendedForYou';

jest.unmock('instantsearch-core/internal');

const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

const withToken = { queryParameters: { userToken: 'user-1' } };

const defaultTemplate = `
  <InstantSearch :search-client="searchClient" index-name="indexName">
    <RecommendedForYou v-bind="props" />
  </InstantSearch>
`;

function mountRecommendedForYou(
  props,
  template = defaultTemplate,
  searchClient = createRecommendSearchClient()
) {
  return mount(
    {
      components: { InstantSearch, RecommendedForYou },
      data() {
        return { searchClient, props };
      },
      template,
    },
    { attachTo: document.body }
  );
}

describe('AisRecommendedForYou', () => {
  describe('slots', () => {
    it('renders the `item` slot for each item, in both layouts', async () => {
      const itemSlotTemplate = `
        <InstantSearch :search-client="searchClient" index-name="indexName">
          <RecommendedForYou v-bind="props">
            <template v-slot:item="{ item, sendEvent }">
              <span class="custom-item">{{ item.objectID }} {{ typeof sendEvent }}</span>
            </template>
          </RecommendedForYou>
        </InstantSearch>
      `;
      const list = mountRecommendedForYou(withToken, itemSlotTemplate);
      const carousel = mountRecommendedForYou(
        { ...withToken, layout: 'carousel' },
        itemSlotTemplate
      );

      await wait(0);
      await nextTick();

      const listItems = list.findAll(
        '.ais-RecommendedForYou-item .custom-item'
      );
      expect(listItems.length).toBeGreaterThan(0);
      expect(listItems.at(0).text()).toBe('1 function');
      expect(
        carousel.findAll('.ais-Carousel-item .custom-item').length
      ).toBeGreaterThan(0);
    });

    it('renders the `header` and `empty` slots', async () => {
      const withItems = mountRecommendedForYou(
        withToken,
        `
        <InstantSearch :search-client="searchClient" index-name="indexName">
          <RecommendedForYou v-bind="props">
            <template v-slot:header="{ items, translations, classNames }">
              <h2 :class="classNames.title" class="custom-header">
                {{ translations.title }} ({{ items.length }})
              </h2>
            </template>
          </RecommendedForYou>
        </InstantSearch>
        `
      );
      const withoutItems = mountRecommendedForYou(
        // `limit: 0` simulates receiving no recommendations
        { ...withToken, limit: 0 },
        `
        <InstantSearch :search-client="searchClient" index-name="indexName">
          <RecommendedForYou v-bind="props">
            <template v-slot:empty>
              <p class="custom-empty">No recommendations</p>
            </template>
          </RecommendedForYou>
        </InstantSearch>
        `
      );

      await wait(0);
      await nextTick();

      const header = withItems.find('.custom-header');
      expect(header.classes()).toContain('ais-RecommendedForYou-title');
      expect(header.text()).toBe('Recommended for you (2)');
      expect(withItems.find('h3').exists()).toBe(false);

      expect(withoutItems.find('.ais-RecommendedForYou--empty').exists()).toBe(
        true
      );
      expect(withoutItems.find('.custom-empty').text()).toBe(
        'No recommendations'
      );
    });

    it('renders only the `default` slot when it is the only slot', async () => {
      const wrapper = mountRecommendedForYou(
        withToken,
        `
        <InstantSearch :search-client="searchClient" index-name="indexName">
          <RecommendedForYou v-bind="props">
            <template v-slot="{ items }">
              <ul class="custom-list">
                <li v-for="item in items" :key="item.objectID">{{ item.objectID }}</li>
              </ul>
            </template>
          </RecommendedForYou>
        </InstantSearch>
        `
      );

      await wait(0);
      await nextTick();

      const root = wrapper.find('.ais-RecommendedForYou');
      expect(root.findAll('.custom-list li').length).toBe(2);
      expect(wrapper.find('.ais-RecommendedForYou-title').exists()).toBe(false);
    });
  });

  it('renders the default list layout', async () => {
    const wrapper = mountRecommendedForYou(withToken);
    await wait(0);
    await nextTick();

    expect(wrapper.find('.ais-RecommendedForYou').exists()).toBe(true);
    expect(wrapper.find('.ais-RecommendedForYou-title').text()).toBe(
      'Recommended for you'
    );
    expect(
      wrapper.findAll('.ais-RecommendedForYou-item').length
    ).toBeGreaterThan(0);
    expect(wrapper.find('.ais-Carousel').exists()).toBe(false);
  });

  it('renders the shared Carousel layout', async () => {
    const wrapper = mountRecommendedForYou({
      ...withToken,
      layout: 'carousel',
    });
    await wait(0);
    await nextTick();

    expect(wrapper.find('.ais-Carousel').exists()).toBe(true);
    expect(wrapper.findAll('.ais-Carousel-item').length).toBeGreaterThan(0);
  });

  it('renders the `empty` slot and sends no request without a user token', async () => {
    const searchClient = createRecommendSearchClient();
    const wrapper = mountRecommendedForYou(
      {},
      `
      <InstantSearch :search-client="searchClient" index-name="indexName">
        <RecommendedForYou v-bind="props">
          <template v-slot:empty>
            <p class="custom-empty">Sign in to see recommendations</p>
          </template>
        </RecommendedForYou>
      </InstantSearch>
      `,
      searchClient
    );

    await wait(0);
    await nextTick();

    expect(searchClient.getRecommendations).not.toHaveBeenCalled();
    expect(wrapper.find('.ais-RecommendedForYou--empty').exists()).toBe(true);
    expect(wrapper.find('.custom-empty').text()).toBe(
      'Sign in to see recommendations'
    );
  });
});
