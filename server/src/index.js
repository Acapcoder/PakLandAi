// Local / Render entry: start the HTTP server. Vercel uses api/index.js instead.
const { default: app } = await import('./app.js');
const { aiEnabled, aiModel } = await import('./gemini.js');
const port = +process.env.PORT || 8000;
const host = process.env.HOST || '0.0.0.0';
app.listen(port, host, () => console.log(`Pakland.ai on http://${host}:${port}  (Gemini ${aiEnabled() ? 'on: ' + aiModel() : 'off'})`));
