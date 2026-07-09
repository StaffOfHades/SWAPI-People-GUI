import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import { Provider } from 'react-redux';
import { useEffect, useState } from 'react';
import configureStore from 'redux-mock-store';
import fetchMock from 'fetch-mock';
import { thunk as thunkMiddleware } from 'redux-thunk';

import {
  LoadingState,
  PeopleFeatureKey,
  initialPeopleState,
  peopleAdapter,
  setSearchTerm,
} from '../people.slice';
import { PeopleSearchbar } from './PeopleSearchbar';

const mockStore = configureStore([thunkMiddleware]);
const pageUrl = 'https://swapi.dev/api/people/?page=1';
const peopleSliceAction = action('People Slice');

interface PeopleSearchbarStoryProps {
  loading: boolean;
  peopleNames: Array<string>;
}

function PeopleSearchbarStory({ loading: isLoading, peopleNames }: PeopleSearchbarStoryProps) {
  const [search, setSearch] = useState(initialPeopleState.search);

  const loading = isLoading ? LoadingState.Pending : LoadingState.Idle;
  const people = peopleNames.map((name, index) => ({
    name,
    url: `https://swapi.dev/api/people/${index}`,
  }));

  const modifiedState = peopleAdapter.addMany(initialPeopleState, people);

  const store = mockStore({
    [PeopleFeatureKey]: {
      ...modifiedState,
      loading,
      search,
    },
  });

  const unsubscribe = store.subscribe(() => {
    const action = store.getActions().slice(-1)[0];
    peopleSliceAction(action);
    if (setSearchTerm.match(action)) {
      setSearch(action.payload);
    }
  });

  useEffect(() => {
    return unsubscribe;
  }, [unsubscribe]);

  useEffect(() => {
    const filteredPeople = people.filter((person) => person.name.includes(search));
    fetchMock.mock(`begin:${pageUrl}`, {
      current: pageUrl,
      count: filteredPeople.length,
      next: null,
      previous: null,
      results: filteredPeople,
    });
    return fetchMock.reset;
  }, [people, search]);

  return (
    <Provider store={store}>
      <PeopleSearchbar />
    </Provider>
  );
}

const meta: Meta<typeof PeopleSearchbarStory> = {
  component: PeopleSearchbarStory,
  title: 'PeopleSearchbar',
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
    peopleNames: {
      description: 'The names of the people to show',
      control: { type: 'object' },
      name: 'People',
    },
  },
  args: {
    loading: initialPeopleState.loading === LoadingState.Pending,
    peopleNames: ['Luke Skywalker', 'C-3PO', 'R2-D2'],
  },
};
