import type { Meta, StoryObj } from '@storybook/react';
import { Provider, connect } from 'react-redux';
import { useEffect } from 'react';
import configureStore from 'redux-mock-store';
import fetchMock from 'fetch-mock';
import { thunk as thunkMiddleware } from 'redux-thunk';

import {
  LoadingState,
  PartialRootState,
  PeopleFeatureKey,
  decreasePage,
  fetchPeoplePage,
  increasePage,
  initialPeopleState,
  peopleAdapter,
  selectMaxPage,
} from '../people.slice';
import {
  PeoplePaginatorLink as BasePeoplePaginatorLink,
  PeoplePaginatorLinkType,
} from './PeoplePaginatorLink';
import { PeoplePaginatorStyles } from '../people-paginator/';

function mapStateToProps(state: PartialRootState) {
  return {
    loading: state[PeopleFeatureKey].loading,
    maxPage: selectMaxPage(state),
    page: state[PeopleFeatureKey].page,
  };
}

// react-redux v9 still supports connect() -- left untouched by this migration.
const PeoplePaginatorLink = connect(mapStateToProps)(BasePeoplePaginatorLink);
const count = Number.MAX_VALUE;
const mockStore = configureStore([thunkMiddleware]);
const pageUrl = 'http://swapi.dev/api/people/?page=1';

interface PeoplePaginatorLinkStoryProps {
  loading: boolean;
  label: string;
  page: number;
  type?: PeoplePaginatorLinkType;
}

function PeoplePaginatorLinkStory({
  label,
  loading: isLoading,
  page,
  type,
}: PeoplePaginatorLinkStoryProps) {
  const loading = isLoading ? LoadingState.Pending : LoadingState.Idle;

  const store = mockStore({
    [PeopleFeatureKey]: {
      ...initialPeopleState,
      count,
      current: pageUrl,
      loading,
      next: pageUrl,
      previous: pageUrl,
      page,
    },
  });

  const unsubscribe = store.subscribe(() => {
    const action = store.getActions().slice(-1)[0];
    // eslint-disable-next-line no-console
    console.log('People Slice', action);
  });

  useEffect(() => {
    return unsubscribe;
  }, [unsubscribe]);

  useEffect(() => {
    fetchMock.mock(`begin:${pageUrl}`, {
      count,
      current: pageUrl,
      next: pageUrl,
      previous: pageUrl,
      results: [],
    });
    return fetchMock.reset;
  }, []);

  return (
    <Provider store={store}>
      <PeoplePaginatorLink pageUrl={pageUrl} type={type}>
        {label}
      </PeoplePaginatorLink>
    </Provider>
  );
}

const meta: Meta<typeof PeoplePaginatorLinkStory> = {
  component: PeoplePaginatorLinkStory,
  decorators: [
    (Story) => (
      <ul className={PeoplePaginatorStyles['people-paginator']}>
        <Story />
      </ul>
    ),
  ],
  title: 'PeoplePaginatorLink',
};
export default meta;

type Story = StoryObj<typeof meta>;

const primaryArgTypes = {
  label: {
    description: 'The text contents of the button',
    control: { type: 'text' },
    name: 'Label',
  },
  loading: {
    description: 'Whether the component is in a loading state',
    control: { type: 'boolean' },
    name: 'Loading',
  },
  page: {
    description: 'The current internal page number',
    control: { type: 'number', min: 1 },
    name: 'Page',
  },
  type: {
    description: 'The link type',
    control: { type: 'select' },
    options: Object.values(PeoplePaginatorLinkType),
    name: 'Type',
  },
};

export const Primary: Story = {
  argTypes: primaryArgTypes,
  args: {
    label: 'Link',
    loading: initialPeopleState.loading === LoadingState.Pending,
    page: initialPeopleState.page,
    type: undefined,
  },
};

export const Previous: Story = {
  argTypes: {
    ...primaryArgTypes,
    type: {
      ...primaryArgTypes.type,
      control: false,
      table: {
        disable: true,
      },
    },
  },
  args: {
    ...Primary.args,
    page: 2,
    label: 'Previous',
    type: PeoplePaginatorLinkType.Previous,
  },
};

export const Next: Story = {
  argTypes: {
    ...primaryArgTypes,
    page: {
      ...primaryArgTypes.page,
      control: false,
      table: {
        disable: true,
      },
    },
    type: {
      ...primaryArgTypes.type,
      control: false,
      table: {
        disable: true,
      },
    },
  },
  args: {
    ...Primary.args,
    label: 'Next',
    type: PeoplePaginatorLinkType.Next,
  },
};
