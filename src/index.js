import { h, render } from 'preact';
import App from './App';
import './index.css';

import { TrigTables } from './trigTables.js';

// Initialize trig table before anything else
TrigTables.initialize(); // No parameters - uses constants

// Then start the app
render(<App />, document.getElementById('app'));