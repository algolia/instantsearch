import { useRange } from 'react-instantsearch';

const options = {
  attribute: 'price',
} satisfies { attribute: string };

function App() {
  const { // TODO(instantsearch v5): `start` is replaced by `currentRefinement`, an object `{ min, max }` (unset values are `undefined` instead of `-Infinity`/`Infinity`), and `refine` takes `{ min, max }`.
  start } = useRange(options);
  return start;
}
