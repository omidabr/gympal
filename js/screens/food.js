// The Food tab (DESIGN.md "Food tab"): off until switched on in Settings. The first view is only today's three ticks;
// everything else is opened from here. Nothing about food is shown on Home.
import * as food from '../food.js';
import * as protein from '../ui/protein.js';
import * as training from './foodtraining.js';

export const TICKS = [['protein', 'Protein'], ['plants', 'Fruit and vegetables'], ['water', 'Water']];
let shown = '';   // the day on screen

export async function render(view, sub) {
  if (sub === 'training') { shown = ''; return training.render(view); }
  const key = shown = food.today(), [day, withProtein] = await Promise.all([food.getDay(key), protein.isOn()]);
  view.innerHTML = `<h1>Food</h1>
    <p class="muted">Today, ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <div class="fd-ticks">${TICKS.map(([id, label]) => `<label class="check"><input type="checkbox" data-tick="${id}" ${day.ticks[id] ? 'checked' : ''}> ${label}</label>`).join('')}</div>
    <p class="muted small">Tick what you feel you had enough of. A new day starts empty.</p>
    ${withProtein ? '<section class="pr" id="protein"></section>' : ''}
    <div class="list fd-more"><a class="hm-row" href="#/food/training"><span><b>Before and after training</b><small>What to eat, simple examples</small></span><span class="go" aria-hidden="true">›</span></a></div>`;
  view.querySelector('.fd-ticks').addEventListener('change', async e => {
    day.ticks[e.target.dataset.tick] = e.target.checked;
    await food.saveDay(day, key);
  });
  if (withProtein) await protein.mount(view.querySelector('#protein'), day, key);
}
// the app stayed open over midnight: show the new day
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && /^#\/food$/.test(location.hash) && shown && shown !== food.today()) dispatchEvent(new Event('hashchange')); });
