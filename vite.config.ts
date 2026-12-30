import { defineConfig, type Plugin } from 'vite';

/** ビルド結果のJS/CSSをindex.htmlへ埋め込み、dist/index.html 1ファイルだけで遊べるようにする */
function singleFile(): Plugin {
  return {
    name: 'single-file',
    enforce: 'post',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
      if (!html || html.type !== 'asset') return;
      let src = String(html.source);
      for (const [name, f] of Object.entries(bundle)) {
        if (f.type === 'chunk') {
          const code = f.code.replace(/<\/script/g, '<\\/script');
          src = src.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, '');
          src = src.replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
          delete bundle[name];
        } else if (name.endsWith('.css')) {
          const css = String(f.source);
          src = src.replace(/<link rel="stylesheet"[^>]*href="[^"]*\.css"[^>]*>/, () => `<style>${css}</style>`);
          delete bundle[name];
        }
      }
      html.source = src;
    },
  };
}

export default defineConfig({ base: './', plugins: [singleFile()], build: { target: 'es2020', modulePreload: false } });
