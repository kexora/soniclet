import type { ComponentType } from 'react';
import type { ThemeConfig, ThemeId } from '../types/radio';
import { BartanTimePage } from './bartan-time/BartanTimePage';
import { BhojpuriBangersPage } from './bhojpuri-bangers/BhojpuriBangersPage';
import { BusDriverPage } from './bus-driver/BusDriverPage';
import { CorporateMajdoorPage } from './corporate-majdoor/CorporateMajdoorPage';
import { DeluxeSalonPage } from './deluxe-salon/DeluxeSalonPage';
import { PapaKeGaanePage } from './papa-ke-gaane/PapaKeGaanePage';
import { RajuMistriPage } from './raju-mistri/RajuMistriPage';
import {
  THEMES,
  THEME_MAP,
  getAdminRoutePath,
  getStaticPageRoutePath,
  getThemeRoutePath,
  isAdminRoutePath,
  parseStaticPageFromLocation,
  parseThemeIdFromLocation,
  type StaticPageId,
} from './routes';
import { StationPageView, type StationPageProps } from './shared/StationPageView';

export {
  THEMES,
  THEME_MAP,
  StationPageView,
  getAdminRoutePath,
  getStaticPageRoutePath,
  getThemeRoutePath,
  isAdminRoutePath,
  parseStaticPageFromLocation,
  parseThemeIdFromLocation,
  type StaticPageId,
};

export interface ThemePageDefinition {
  theme: ThemeConfig;
  Component: ComponentType<StationPageProps>;
}

const COMPONENT_BY_ID: Record<string, ComponentType<StationPageProps>> = {
  'deluxe-salon': DeluxeSalonPage,
  'bus-driver': BusDriverPage,
  'bhojpuri-bangers': BhojpuriBangersPage,
  'bartan-time': BartanTimePage,
  'raju-mistri': RajuMistriPage,
  'papa-ke-gaane': PapaKeGaanePage,
  'corporate-majdoor': CorporateMajdoorPage,
};

export const THEME_PAGE_LIST: ThemePageDefinition[] = THEMES.map((theme) => ({
  theme,
  Component: COMPONENT_BY_ID[theme.id] ?? StationPageView,
}));

export const THEME_PAGE_MAP: Record<string, ThemePageDefinition> = Object.fromEntries(
  THEME_PAGE_LIST.map((entry) => [entry.theme.id, entry]),
);
