import { BrowserRouter as Router, Link, Route, Routes } from 'react-router-dom';
import { PeoplePage } from '@teachable/swapi-gui/people';
import type { JSX } from 'react';

import styles from './App.module.scss';

export function App(): JSX.Element {
  return (
    <div className={styles.App}>
      <Router>
        <div>
          <ul className={styles['App-header']}>
            <li>
              <Link className={styles['App-link']} to="/">
                People
              </Link>
            </li>
          </ul>

          <Routes>
            <Route path="/" element={<PeoplePage className={styles['App-content']} />} />
          </Routes>
        </div>
      </Router>
    </div>
  );
}

export default App;
