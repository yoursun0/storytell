import './style.css';
import { openingLevel } from './data/levels.ts';
import { mountStage } from './view/stage.ts';

mountStage(document.querySelector<HTMLElement>('#app')!, openingLevel);
