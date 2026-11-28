import { loadConfig } from './src/config.js';
import { createGoogleAuth } from './src/google.js';
import { loadResources } from './src/resources.js';
import { createApp } from './src/app.js';
import { detectBrand } from './src/brand.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const resources = await loadResources(new URL('./resources.json', import.meta.url));
const google = createGoogleAuth(config);
const app = createApp({ config, google, resources, brand: detectBrand() });

app.listen(config.port, () => {
  console.log(`Theta Xi Resources running on port ${config.port}`);
  console.log(`Google redirect URI: ${google.redirectUri}`);
});
