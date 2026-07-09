import type { Meta, StoryObj } from '@storybook/react';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';

import { PeopleFeatureKey, initialPeopleState, peopleAdapter } from '../people.slice';
import { PeopleListItem } from './PeopleListItem';
import { PeopleListStyles } from '../people-list';

const mockStore = configureStore();

interface PeopleListItemStoryProps {
  name: string;
}

function PeopleListItemStory({ name }: PeopleListItemStoryProps) {
  const person = { name, url: 'https://swapi.dev/api/people/1/' };
  const modifiedState = peopleAdapter.addOne(initialPeopleState, person);
  const store = mockStore({ [PeopleFeatureKey]: modifiedState });

  return (
    <Provider store={store}>
      <PeopleListItem id={person.url} />
    </Provider>
  );
}

const meta: Meta<typeof PeopleListItemStory> = {
  component: PeopleListItemStory,
  decorators: [
    (Story) => (
      <ul className={PeopleListStyles['people-list']}>
        <Story />
      </ul>
    ),
  ],
  title: 'PeopleListItem',
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  argTypes: {
    name: {
      description: 'The name of the person',
      control: { type: 'text' },
      name: 'Name',
    },
  },
  args: {
    name: 'Luke Skywalker',
  },
};
