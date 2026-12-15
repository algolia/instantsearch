import { Hits, Hit as Hit_ } from 'react-instantsearch';
import { Hit } from './Hit';

const items: Hit_[] = [];

export const results = <Hits hitComponent={Hit} />;
