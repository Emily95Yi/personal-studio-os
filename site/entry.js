import { experienceRoute } from './year-end-config.js';
const experience = Boolean(experienceRoute(location.hash));
window.addEventListener('hashchange', () => {
  if (Boolean(experienceRoute(location.hash)) !== experience) location.reload();
});
if (experience) await import('./year-end-app.js');
else await import('./app.js');
