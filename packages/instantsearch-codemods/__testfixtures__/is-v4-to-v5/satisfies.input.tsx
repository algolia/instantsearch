import { useRange } from 'react-instantsearch';

const options = {
  attribute: 'price',
} satisfies { attribute: string };

function App() {
  const { start } = useRange(options);
  return start;
}
