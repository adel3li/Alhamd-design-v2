import type { Messages } from '../types';
import type { ar } from '../ar';
import * as core from './core';
import * as onboarding from './onboarding';
import * as journal from './journal';
import * as home from './home';
import * as reflection from './reflection';
import * as tasbih from './tasbih';
import * as hisn from './hisn';
import * as settings from './settings';
import * as consistency from './consistency';
import * as share from './share';
import * as charts from './charts';
import * as info from './info';
import * as journey from './journey';
import * as content from './content';
import * as paywall from './paywall';

export const en: Messages<typeof ar> = { ...core, ...onboarding, ...journal, ...home, ...reflection, ...tasbih, ...hisn, ...settings, ...consistency, ...share, ...charts, ...info, ...journey, ...content, ...paywall };
