import { Hits, useInstantSearch } from 'react-instantsearch';

export function Results() {
  const { status } = useInstantSearch();
  return status === 'idle' ? <Hits hitComponent={Hit} /> : null;
}
