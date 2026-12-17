import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PresenceManager,
  isPresenceThemeId,
  PRESENCE_THEME_IDS,
} from '../server/presenceManager.ts';
import {
  getUiStrings,
  localizeLanguageName,
  getLocalizedMood,
  getLocalizedThemeCopy,
} from './i18n.ts';
import { THEME_MAP } from '../pages/routes.ts';

test('PresenceManager tracks live listener counts per theme accurately', () => {
  const manager = new PresenceManager();

  const initial = manager.getSnapshot();
  assert.equal(initial.total, 0);
  for (const id of PRESENCE_THEME_IDS) {
    assert.equal(initial.counts[id], 0);
  }

  // First listener joins bus-and-safar
  assert.equal(manager.join('client-1', 'bus-and-safar'), true);
  assert.equal(manager.getSnapshot().counts['bus-and-safar'], 1);
  assert.equal(manager.getSnapshot().total, 1);

  // Duplicate join to same theme is idempotent and returns false
  assert.equal(manager.join('client-1', 'bus-and-safar'), false);
  assert.equal(manager.getSnapshot().counts['bus-and-safar'], 1);

  // Second listener joins bus-and-safar
  assert.equal(manager.join('client-2', 'bus-and-safar'), true);
  assert.equal(manager.getSnapshot().counts['bus-and-safar'], 2);
  assert.equal(manager.getSnapshot().total, 2);

  // Second listener switches to salon-and-chill
  assert.equal(manager.join('client-2', 'salon-and-chill'), true);
  const afterSwitch = manager.getSnapshot();
  assert.equal(afterSwitch.counts['bus-and-safar'], 1);
  assert.equal(afterSwitch.counts['salon-and-chill'], 1);
  assert.equal(afterSwitch.total, 2);

  // First listener leaves
  assert.equal(manager.leave('client-1'), true);
  assert.equal(manager.leave('client-1'), false);
  const afterLeave = manager.getSnapshot();
  assert.equal(afterLeave.counts['bus-and-safar'], 0);
  assert.equal(afterLeave.counts['salon-and-chill'], 1);
  assert.equal(afterLeave.total, 1);
});

test('isPresenceThemeId validates known themes and rejects unknown slugs', () => {
  assert.equal(isPresenceThemeId('salon-and-chill'), true);
  assert.equal(isPresenceThemeId('bus-and-safar'), true);
  assert.equal(isPresenceThemeId('desi-and-bhojpuri-tadka'), true);
  assert.equal(isPresenceThemeId('unknown-theme'), false);
  assert.equal(isPresenceThemeId(null), false);
  assert.equal(isPresenceThemeId(undefined), false);
});

test('i18n translates UI labels, languages, moods, and theme copy between English and Hindi', () => {
  const en = getUiStrings('en');
  const hi = getUiStrings('hi');

  assert.equal(en.listeningLabel(3), 'listening');
  assert.equal(hi.listeningLabel(3), 'सुन रहे हैं');
  assert.equal(en.changeTheme, 'Change Theme');
  assert.equal(hi.changeTheme, 'थीम बदलें');

  assert.equal(localizeLanguageName('Punjabi', 'en'), 'Punjabi');
  assert.equal(localizeLanguageName('Punjabi', 'hi'), 'पंजाबी');
  assert.equal(localizeLanguageName('Bhojpuri', 'hi'), 'भोजपुरी');

  assert.equal(getLocalizedMood('happy', 'en').label, 'Happy');
  assert.equal(getLocalizedMood('happy', 'hi').label, 'खुश');
  assert.equal(getLocalizedMood('breakup', 'en').label, 'Breakup');
  assert.equal(getLocalizedMood('breakup', 'hi').label, 'ब्रेकअप');

  const busTheme = THEME_MAP['bus-and-safar'];
  const busEn = getLocalizedThemeCopy(busTheme, 'en');
  const busHi = getLocalizedThemeCopy(busTheme, 'hi');

  assert.equal(busEn.displayName, 'Bus & Safar');
  assert.equal(busEn.heroTitle, 'BUS & SAFAR');
  assert.equal(busEn.sfxPrimaryLabel, 'Horn OK Please');
  assert.equal(busHi.displayName, busTheme.hindiTitle);
  assert.equal(busHi.heroTitle, busTheme.hindiTitle);
  assert.equal(busHi.topKicker, 'विंडो सीट • नॉन-स्टॉप सफ़र');
  assert.equal(busHi.subKicker, 'बस, ट्रेन और कार सफ़र के गाने');

  const devanagariRe = /[\u0900-\u097F]/;
  for (const id of PRESENCE_THEME_IDS) {
    const theme = THEME_MAP[id];
    const enCopy = getLocalizedThemeCopy(theme, 'en');
    const hiCopy = getLocalizedThemeCopy(theme, 'hi');

    assert.equal(devanagariRe.test(enCopy.displayName), false, `${id} EN displayName leaked Hindi`);
    assert.equal(devanagariRe.test(enCopy.heroTitle), false, `${id} EN heroTitle leaked Hindi`);
    assert.equal(devanagariRe.test(enCopy.dropdownSubtitle), false, `${id} EN dropdownSubtitle leaked Hindi`);
    assert.equal(devanagariRe.test(enCopy.sfxPrimaryLabel), false, `${id} EN sfxPrimaryLabel leaked Hindi`);
    assert.equal(devanagariRe.test(enCopy.sfxSecondaryLabel), false, `${id} EN sfxSecondaryLabel leaked Hindi`);

    assert.equal(devanagariRe.test(hiCopy.displayName), true, `${id} HI displayName missing Hindi`);
    assert.equal(devanagariRe.test(hiCopy.heroTitle), true, `${id} HI heroTitle missing Hindi`);
    assert.equal(devanagariRe.test(hiCopy.dropdownSubtitle), true, `${id} HI dropdownSubtitle missing Hindi`);
    assert.equal(devanagariRe.test(hiCopy.sfxPrimaryLabel), true, `${id} HI sfxPrimaryLabel missing Hindi`);
  }
});
