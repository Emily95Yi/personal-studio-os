import { experienceHref } from '../site/year-end-config.js';

const route = experienceHref('participant');
if (location.hash.split('?')[0] !== route) {
  history.replaceState(null, '', '/' + route);
}
await import('../site/year-end-app.js');
