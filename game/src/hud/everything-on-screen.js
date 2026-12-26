// Puts the labels round the edge of the picture and keeps them true. The middle belongs to the country.
import { ButtonMinimap } from '../map/button-minimap.js';
import { CounterStrip } from './counter-strip.js';
import { KeyPrompt } from './key-prompt.js';
import { LandmarkLabels } from './landmark-labels.js';
import { TaskCard } from './task-card.js';
import { SpeedReading } from './speed-reading.js';
import { ThreeWaysCard } from './three-ways-card.js';
import { WhatThePullIsFor } from './what-the-pull-is-for.js';
import { WhatThePullIsAboutToDo } from './what-the-pull-is-about-to-do.js';
import { WarmthAsAZip } from './warmth-as-a-zip.js';
import { heIsGettingUp } from '../story/he-gets-up.js';

export class EverythingOnScreen {
  constructor(hud, news, pattern, press) {
    this.hud = hud;
    this.news = news;
    this.task = new TaskCard(hud);
    this.warmth = new WarmthAsAZip(hud);
    this.ways = new ThreeWaysCard(hud, press);
    this.map = new ButtonMinimap(hud, pattern, () => press('map'));
    this.speed = new SpeedReading(hud);
    this.strip = new CounterStrip(hud);
    this.prompt = new KeyPrompt(hud, () => press('use'), () => press('sew'));
    this.pull = new WhatThePullIsFor(hud);
    this.riding = new WhatThePullIsAboutToDo(hud);
    this.names = new LandmarkLabels(hud);
  }

  update(game, dt) {
    const { state, plan, pages, camera } = game;
    this.task.update(state, this.names.goalNamed);
    this.news.update(state, plan, dt);
    this.warmth.update(state, dt);
    this.ways.update(plan, state.chosenWay, game.dilemma, state.mender.mode, game.world.routes, game.thirdAnswer.ifSewn, state.joined);
    this.speed.update(state, game.speed);
    this.map.update(state, plan.ways, dt);
    this.strip.update(state);
    this.prompt.update(game, dt);
    this.pull.update(game, camera.lens);
    this.riding.update(game, camera.lens);
    this.names.update(state, camera.lens, Boolean(pages.current), Boolean(game.dilemma), dt);
    this.hud.classList.toggle('map-open', pages.current === 'map');
    this.hud.classList.toggle('waking', heIsGettingUp(state) && !pages.current);
    this.hud.classList.toggle('aloft', state.mender.mode === 'glide');
    pages.update(dt);
  }
}
