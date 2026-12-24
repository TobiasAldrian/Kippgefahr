import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Baut das ganze Spiel in eine einzige HTML-Datei, die ohne Internet läuft.
 * Der Code kommt als klassisches Skript ans Ende, weil lokal geöffnete Dateien
 * mit Modul-Skripten je nach Browser nicht starten.
 */
function singleHtmlFile(): Plugin {
  return {
    name: 'eine-html-datei',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
      if (page?.type !== 'asset') return;
      let html = String(page.source);
      let scripts = '';
      let styles = '';
      for (const [key, file] of Object.entries(bundle)) {
        if (file === page) continue;
        if (file.type === 'chunk') scripts += file.code;
        else if (file.fileName.endsWith('.css')) styles += String(file.source);
        else this.error(`${file.fileName} ist noch nicht in die HTML-Datei eingebettet`);
        delete bundle[key];
      }
      html = html.replace(/\s*<script type="module"[^>]*><\/script>/g, '').replace(/\s*<link rel="stylesheet"[^>]*>/g, '');
      html = html.replace('</head>', () => `<style>${styles}</style>\n  </head>`);
      html = html.replace('</body>', () => `<script>${scripts.replaceAll('</script', '<\\/script')}</script>\n  </body>`);
      page.source = html;
      page.fileName = 'kippgefahr.html';
    },
  };
}

export default defineConfig({
  plugins: [singleHtmlFile()],
  // MIDI-Spuren kennt Vite nicht von selbst.
  assetsInclude: ['**/*.mid'],
  build: {
    target: 'es2022',
    modulePreload: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rolldownOptions: { output: { format: 'iife' } },
  },
  test: { include: ['tests/**/*.test.ts'] },
});
