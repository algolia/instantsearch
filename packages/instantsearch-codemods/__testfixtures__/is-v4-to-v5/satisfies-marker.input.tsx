import { useRange } from 'react-instantsearch';

const message = ' as __AIS_SATISFIES_0__';
const options = {
  attribute: 'price',
} satisfies { attribute: string };

function App() {
  useRange(options);
  return message;
}
