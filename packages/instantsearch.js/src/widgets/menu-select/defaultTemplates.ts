import type { MenuSelectComponentTemplates } from '../../components/MenuSelect/MenuSelect';

const defaultTemplates: MenuSelectComponentTemplates = {
  item({ label, count }) {
    return `${label} (${count.toLocaleString()})`;
  },
  defaultOption() {
    return 'See all';
  },
};

export default defaultTemplates;
