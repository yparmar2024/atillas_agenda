// Product defaults, kept separate from user-owned data.
export const appConfig = {
  timerPresets: [5, 10, 15],
  taskCategories: ['Personal', 'School', 'Work', 'Other'],
  rewards: { task: 1, perMinute: 1 },
};

export const sessionReward = (seconds: number) =>
  Math.floor(seconds / 60) * appConfig.rewards.perMinute;

export const wardrobeCatalog = [
  {
    id: 'jersey',
    name: 'Stevens jersey',
    slot: 'outfit',
    price: 0,
    level: 1,
    description: 'A familiar red jersey, ready to wear.',
  },
  {
    id: 'bow-tie',
    name: 'Bow tie',
    slot: 'neck',
    price: 30,
    level: 1,
    description: 'A little polish for study time.',
  },
  {
    id: 'bucket-hat',
    name: 'Bucket hat',
    slot: 'head',
    price: 60,
    level: 2,
    description: 'A sunny-day favorite.',
  },
] as const;
export type ItemId = (typeof wardrobeCatalog)[number]['id'];
