import { Provider } from 'react-redux';
import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import { fetchPeoplePage } from '@teachable/swapi-gui/people';

import { App } from './app';
import store from './store';

store.dispatch(fetchPeoplePage({ pageUrl: 'https://swapi.dev/api/people/?page=1' }));

const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);

root.render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>
);
