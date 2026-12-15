import { useHits } from 'react-instantsearch';

type Hits = { total: number };

export function Results({ hits }: { hits: Hits }) {
  useHits();
  return hits;
}
