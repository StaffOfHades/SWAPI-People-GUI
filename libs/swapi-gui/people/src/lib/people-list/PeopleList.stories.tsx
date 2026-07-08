import type { Meta, StoryObj } from '@storybook/react';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';

import { LoadingState, PeopleFeatureKey, initialPeopleState, peopleAdapter } from '../people.slice';
import { PeopleList } from './PeopleList';

const mockStore = configureStore();

interface PeopleListStoryProps {
  loading: boolean;
  perPage: number;
  peopleNames: Array<string>;
}

function PeopleListStory({ loading: isLoading, perPage, peopleNames }: PeopleListStoryProps) {
  const loading = isLoading ? LoadingState.Pending : LoadingState.Idle;
  const people = peopleNames.map((name, index) => ({
    name,
    url: `https://swapi.dev/api/people/${index}`,
  }));

  const modifiedState = peopleAdapter.addMany(initialPeopleState, people);

  const store = mockStore({ [PeopleFeatureKey]: { ...modifiedState, loading, perPage } });

  return (
    <Provider store={store}>
      <PeopleList />
    </Provider>
  );
}

const meta: Meta<typeof PeopleListStory> = {
  component: PeopleListStory,
  title: 'PeopleList',
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  argTypes: {
    loading: {
      description: 'Whether the component is in a loading state',
      control: { type: 'boolean' },
      name: 'Loading',
    },
    perPage: {
      description: 'The number of people to show per page',
      control: { type: 'number', min: 1 },
      name: 'Per Page',
    },
    peopleNames: {
      description: 'The names of the people to show',
      control: { type: 'object' },
      name: 'People',
    },
  },
  args: {
    loading: initialPeopleState.loading === LoadingState.Pending,
    perPage: initialPeopleState.perPage,
    peopleNames: ['Luke Skywalker', 'C-3PO', 'R2-D2'],
  },
};
