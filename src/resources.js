// Loads and validates resources.json so a typo fails loudly at startup
// (and in `npm test`) instead of showing a broken page.
import { readFile } from 'node:fs/promises';

function optionalString(value, where) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') throw new Error(`${where} must be text`);
  return value.trim();
}

function requiredString(value, where) {
  const s = optionalString(value, where);
  if (!s) throw new Error(`${where} is required`);
  return s;
}

function parseUrl(value, where) {
  const raw = optionalString(value, where);
  if (!raw) return null; // empty = placeholder, shown as "Link coming soon"
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`${where} is not a valid URL: ${raw}`);
  }
  if (url.protocol !== 'https:') throw new Error(`${where} must start with https://`);
  return url.href;
}

export function validateResources(data) {
  if (!data || !Array.isArray(data.sections)) {
    throw new Error('resources.json must contain a "sections" list');
  }
  return data.sections.map((section, i) => {
    const where = `sections[${i}]`;
    const items = section.resources ?? [];
    if (!Array.isArray(items)) throw new Error(`${where}.resources must be a list`);
    return {
      title: requiredString(section.title, `${where}.title`),
      description: optionalString(section.description, `${where}.description`),
      emptyMessage: optionalString(section.emptyMessage, `${where}.emptyMessage`) || 'Coming soon.',
      resources: items.map((item, j) => {
        const w = `${where}.resources[${j}]`;
        return {
          title: requiredString(item.title, `${w}.title`),
          description: optionalString(item.description, `${w}.description`),
          url: parseUrl(item.url, `${w}.url`),
        };
      }),
    };
  });
}

export async function loadResources(fileUrl) {
  const text = await readFile(fileUrl, 'utf8');
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`resources.json is not valid JSON: ${err.message}`);
  }
  return validateResources(data);
}
