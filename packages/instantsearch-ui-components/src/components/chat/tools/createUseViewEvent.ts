import type { Hooks } from '../../../types';
import type { ClientSideToolComponentProps } from 'instantsearch-core';

type ViewItem = { objectID: string; __position: number };

/**
 * Sends the `view:internal` insights event once per set of shown items, when
 * instant search is idle.
 */
export function createUseViewEvent({
  useEffect,
  useRef,
}: Pick<Hooks, 'useEffect' | 'useRef'>) {
  return function useViewEvent({
    items,
    sendEvent,
    instantSearchStatus,
  }: {
    items: ViewItem[];
    sendEvent: ClientSideToolComponentProps['context']['sendEvent'];
    instantSearchStatus: string;
  }) {
    const viewedItemsSignature = items
      .map((item) => `${item.objectID}:${item.__position}`)
      .join('|');
    const lastViewedItemsSignatureRef = useRef<string | undefined>(undefined);

    useEffect(() => {
      if (
        instantSearchStatus !== 'idle' ||
        items.length === 0 ||
        viewedItemsSignature === lastViewedItemsSignatureRef.current
      ) {
        return;
      }

      const timer = setTimeout(() => {
        lastViewedItemsSignatureRef.current = viewedItemsSignature;
        sendEvent('view:internal', items, 'items_shown');
      }, 0);

      return () => {
        clearTimeout(timer);
      };
    }, [instantSearchStatus, items, sendEvent, viewedItemsSignature]);
  };
}
