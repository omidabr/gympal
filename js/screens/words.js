// "Gym words": one plain sentence each, opened from Settings (DESIGN.md "Gym words").
const WORDS = [
  ['In your plan', [
    ['Rep', 'One full movement, for example one squat down and up.'],
    ['Set', 'A group of reps without a break. After it you rest.'],
    ['3 × 8–12', '3 sets of 8 to 12 reps each.'],
    ['Rest', 'The break between two sets.'],
    ['Warm-up set', 'A light set before the real ones. It is not counted.'],
    ['Superset', 'Two exercises back to back, and only then a rest. GymPal writes them as 2a and 2b.'],
    ['Circuit', 'A few exercises one after the other, for several rounds.'],
    ['Per side', 'Do it with one arm or leg, then the same with the other.'],
  ]],
  ['How hard', [
    ['Reps in the tank', 'How many more good reps you could still do when you stop. Also called RIR.'],
    ['Failure', 'When you cannot do one more rep with good form. You don\'t need to get there.'],
    ['Form', 'How well you do the movement. If it gets sloppy, use less weight.'],
    ['Range of motion', 'How far you move, from the start to the end of a rep.'],
  ]],
  ['Kinds of exercise', [
    ['Compound', 'More than one joint moves and several muscles work, like a squat or a row.'],
    ['Isolation', 'One joint moves and mostly one muscle works, like a biceps curl.'],
    ['Press', 'You push a weight away from you or over your head.'],
    ['Row', 'You pull a weight toward your body.'],
    ['Lunge', 'One foot steps out and you bend both knees.'],
    ['Hinge', 'You bend at the hips and keep your back flat, like in a deadlift.'],
    ['Bodyweight', 'No weights, only your own body.'],
  ]],
  ['In the gym', [
    ['Barbell', 'The long bar with plates on both ends. A standard one weighs 20 kg.'],
    ['EZ bar', 'A shorter, bent bar that is easier on the wrists.'],
    ['Dumbbell', 'A short weight for one hand.'],
    ['Kettlebell', 'A round weight with a handle on top.'],
    ['Plates', 'The round weights you put on a bar.'],
    ['Cable', 'A machine where you pull a handle on a cable.'],
    ['Weight stack', 'The pile of blocks in a machine. You choose the weight with a pin.'],
    ['Rack', 'The frame that holds the bar. Its safety arms catch the bar if you can\'t lift it.'],
    ['Spotter', 'Someone who stands by to help if you can\'t finish a rep.'],
  ]],
  ['Timers', [
    ['Tabata', '20 seconds of work, 10 seconds of rest, usually 8 times.'],
    ['EMOM', '"Every minute on the minute": start a set each minute, rest for what is left of it.'],
    ['AMRAP', '"As many rounds as possible" in a set time.'],
    ['For time', 'Finish the work, and see how long it took.'],
  ]],
];
export function render(view) {
  view.innerHTML = `<p><a href="#/settings" class="back" data-back>‹ Back</a></p><h1>Gym words</h1>
    ${WORDS.map(([h, ws]) => `<h2 class="fd-h">${h}</h2><dl class="gw">${ws.map(([w, t]) => `<dt>${w}</dt><dd>${t}</dd>`).join('')}</dl>`).join('')}`;
}
