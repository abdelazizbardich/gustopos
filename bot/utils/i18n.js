const fs = require('fs');
const path = require('path');

const SUPPORTED_LANGS = ['en', 'ar', 'fr'];
const CACHE = {};

const loadLocale = (lang) => {
  if (CACHE[lang]) {
    return CACHE[lang];
  }

  const localePath = path.join(__dirname, '..', 'locales', `${lang}.json`);
  if (!fs.existsSync(localePath)) {
    return {};
  }

  const content = fs.readFileSync(localePath, 'utf8');
  CACHE[lang] = JSON.parse(content);
  return CACHE[lang];
};

const t = (key, lang = 'en', replacements = {}) => {
  const locale = loadLocale(SUPPORTED_LANGS.includes(lang) ? lang : 'en');
  let text = locale[key] || key;
  Object.keys(replacements).forEach((name) => {
    text = text.replace(new RegExp(`\{${name}\}`, 'g'), replacements[name]);
  });
  return text;
};

module.exports = {
  t,
};
