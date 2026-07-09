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
  decreasePage,
  increasePage,
  initialPeopleState,
} from '../people.slice';
import { PeoplePaginator } from './PeoplePaginator';

const mockStore = configureStore([thunkMiddleware]);
const pageUrl = 'https://swapi.dev/api/people/?page=1';
const peopleSliceAction = action('People Slice');

interface PeoplePaginatorStoryProps {
  count: number;
  loading: boolean;
  perPage: number;
}

function PeoplePaginatorStory({ count, loading: isLoading, perPage }: PeoplePaginatorStoryProps) {
  const [page, setPage] = useState(initialPeopleState.page);

  const loading = isLoading ? LoadingState.Pending : LoadingState.Idle;

  const store = mockStore({
    [PeopleFeatureKey]: {
      ...initialPeopleState,
      count,
      loading,
      next: pageUrl,
      page,
      perPage,
    },
  });

  const unsubscribe = store.subscribe(() => {
    const action = store.getActions().slice(-1)[0];
    peopleSliceAction(action);
    if (decreasePage.match(action)) {
      setPage(page - 1);
    } else if (increasePage.match(action)) {
      setPage(page + 1);
    }
  });

  useEffect(() => {
    return unsubscribe;
  }, [unsubscribe]);

  useEffect(() => {
    fetchMock.mock(`begin:${pageUrl}`, {
      current: pageUrl,
      count,
      next: pageUrl,
      previous: null,
      results: [],
    });
    return fetchMock.reset;
  }, [count]);

  return (
    <Provider store={store}>
      <PeoplePaginator />
    </Provider>
  );
}

const meta: Meta<typeof PeoplePaginatorStory> = {
  component: PeoplePaginatorStory,
  title: 'PeoplePaginator',
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  argTypes: {
    count: {
      description: 'The number of people in total',
      control: { type: 'number', min: 1 },
      name: 'Count',
    },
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
  },
  args: {
    count: initialPeopleState.perPage,
    loading: initialPeopleState.loading === LoadingState.Pending,
    perPage: initialPeopleState.perPage,
  },
};
