// The Food tab (DESIGN.md "Food tab"): off until switched on in Settings. The first view is only today's three ticks;
// everything else is opened from here. Nothing about food is shown on Home.
import { date } from '../persian.js';
import * as food from '../food.js';
import * as protein from '../ui/protein.js';
import * as training from './foodtraining.js';
import * as foods from '../foods.js';
import * as diary from './diary.js';
import * as calc from './foodcalc.js';
import * as energy from './foodenergy.js';

export const TICKS = [['protein', 'Protein'], ['plants', 'Fruit and vegetables'], ['water', 'Water']];
let shown = '';   // the day on screen

const row = (href, name, sub) => `<a class="hm-row" href="${href}"><span><b>${name}</b><small>${sub}</small></span><span class="go" aria-hidden="true">›</span></a>`;
export async function render(view, sub, a, b) {
  shown = food.today();
  if (sub === 'training') return training.render(view);
  if (sub === 'diary') return diary.render(view, a);
  if (sub === 'add') return diary.renderAdd(view, a, b);
  if (sub === 'recipe') return calc.render(view);
  if (sub === 'energy') return energy.render(view);
  const key = shown, [day, withProtein, withEnergy] = await Promise.all([food.getDay(key), protein.isOn(), energy.isOn()]);
  const eaten = foods.dayItems(day).length;
  view.innerHTML = `<h1>Food</h1>
    <p class="muted">Today, ${date(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }, 'en-GB')}</p>
    <div class="fd-ticks">${TICKS.map(([id, label]) => `<label class="check"><input type="checkbox" data-tick="${id}" ${day.ticks[id] ? 'checked' : ''}> ${label}</label>`).join('')}</div>
    <p class="muted small">Tick what you feel you had enough of. A new day starts empty.</p>
    ${withProtein ? '<section class="pr" id="protein"></section>' : ''}
    <div class="list fd-more">${row('#/food/diary', 'Food diary', eaten ? `Today: about ${Math.round(foods.dayProtein(day))} g protein` : 'Breakfast, lunch, dinner, snacks')}
      ${row('#/food/recipe', 'Recipe calculator', 'Protein in one portion of what you cook')}
      ${withEnergy ? row('#/food/energy', 'My energy need', 'A daily range, and your goal') : ''}
      ${row('#/food/training', 'Before and after training', 'What to eat, simple examples')}</div>`;
  view.querySelector('.fd-ticks').addEventListener('change', async e => {
    day.ticks[e.target.dataset.tick] = e.target.checked;
    await food.saveDay(day, key);
  });
  if (withProtein) await protein.mount(view.querySelector('#protein'), day, key);
}
// the app stayed open over midnight: show the new day
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && /^#\/food(\/diary)?$/.test(location.hash) && shown && shown !== food.today()) dispatchEvent(new Event('hashchange')); });
