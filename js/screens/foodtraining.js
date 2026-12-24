// "Before and after training": one short page of simple examples, opened from the bottom of the Food tab.
// Every line follows one of the sources listed at the bottom of the page (checked Dec 24). No "30-minute window".
const src = (url, text) => `<li><a href="${url}" target="_blank" rel="noopener">${text}</a></li>`;

export function render(view) {
  view.innerHTML = `<p><a href="#/food" class="back" data-back>‹ Back</a></p><h1>Before and after training</h1>
    <p>What you eat over the whole day matters more than the exact time. These are examples, not rules.</p>
    <h2 class="fd-h">Before</h2>
    <ul class="plain">
      <li><b>2 to 3 hours before:</b> a normal meal, for example chicken and rice.</li>
      <li><b>Less than an hour before:</b> something small and easy, for example a banana or a low-fat yogurt.</li>
      <li><b>Short or easy training:</b> it is fine to go without eating first, if you feel good.</li>
      <li>Fatty or very high-fibre food just before can upset your stomach.</li></ul>
    <h2 class="fd-h">After</h2>
    <ul class="plain">
      <li><b>Your next normal meal,</b> with some protein and some carbs. If you can, within about 2 hours.</li>
      <li>For example eggs and bread, lentils and rice, or yogurt and fruit.</li>
      <li>No need to hurry. For muscle, the protein of the whole day counts more than the minute you eat it.</li></ul>
    <h2 class="fd-h">Water</h2>
    <ul class="plain"><li>Drink some before, during and after. More when it is hot or you sweat a lot.</li></ul>
    <p class="fd-warn"><span class="warn-i" aria-hidden="true">⚠</span> <b>Diabetes?</b> Training can make your blood sugar too low if you take insulin or some other diabetes medicines. Follow your doctor's advice about food and training, not this page.</p>
    <details class="sec credits"><summary>Sources</summary><div class="small muted"><ul class="plain">
      ${src('https://www.bhf.org.uk/informationsupport/heart-matters-magazine/nutrition/food-for-fitness', 'British Heart Foundation: Food for fitness')}
      ${src('https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/exercise/art-20045506', 'Mayo Clinic: Eating and exercise')}
      ${src('https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/', 'Morton and others, 2018: protein and strength training, a review of 49 studies')}
      ${src('https://www.mayoclinic.org/diseases-conditions/diabetes/in-depth/diabetes-and-exercise/art-20045697', 'Mayo Clinic: Diabetes and exercise')}</ul></div></details>`;
}
