import type { ComponentType } from 'react';
import type { ThemeConfig } from '../types/radio';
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

export const THEME_PAGE_LIST: ThemePageDefinition[] = THEMES.map((theme) => ({
  theme,
  Component: StationPageView,
}));

export const THEME_PAGE_MAP: Record<string, ThemePageDefinition> = Object.fromEntries(
  THEME_PAGE_LIST.map((entry) => [entry.theme.id, entry]),
);
