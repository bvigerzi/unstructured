import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import embeds from 'astro-embed/integration';
import { unified } from '@astrojs/markdown-remark';
import rehypeUnwrapImages from 'rehype-unwrap-images';
import path from 'node:path';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));
const testPostsDirectory = process.env.POSTS_DIR;

if (process.env.POSTS_FIXTURES_ONLY) {
  const fixturesDirectory = realpathSync(path.join(projectDirectory, 'tests', 'fixtures'));
  const resolvedPostsDirectory =
    testPostsDirectory && existsSync(testPostsDirectory) ? realpathSync(path.resolve(testPostsDirectory)) : undefined;
  if (!resolvedPostsDirectory?.startsWith(fixturesDirectory + path.sep)) {
    throw new Error(
      `Test builds may only use simulated posts from tests/fixtures/, but POSTS_DIR is ${testPostsDirectory ?? 'not set'}.`,
    );
  }
}
const testWorkspace = testPostsDirectory
  ? path.join(projectDirectory, 'node_modules', '.astro-tests', path.basename(testPostsDirectory))
  : undefined;
const testDirectories = testWorkspace
  ? {
      root: testWorkspace,
      srcDir: path.join(projectDirectory, 'src'),
      publicDir: path.join(projectDirectory, 'public'),
      cacheDir: path.join(testWorkspace, 'cache'),
      outDir: path.join(testWorkspace, 'dist'),
    }
  : {};

export default defineConfig({
  site: 'https://unstructured.fyi',
  ...testDirectories,
  integrations: [react(), embeds(), mdx()],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Bodoni Moda',
      cssVariable: '--font-title',
      fallbacks: ['Didot', 'Georgia', 'serif'],
      options: {
        variants: [{ src: [path.join(projectDirectory, 'src/assets/fonts/bodoni-moda.woff2')], weight: '400 900', style: 'normal' }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Martian Mono',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'monospace'],
      options: {
        variants: [
          { src: [path.join(projectDirectory, 'src/assets/fonts/martian-mono.woff2')], weight: '100 800', stretch: '75% 112.5%', style: 'normal' },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Martian Mono Code',
      cssVariable: '--font-code',
      fallbacks: ['ui-monospace', 'monospace'],
      options: {
        variants: [
          { src: [path.join(projectDirectory, 'src/assets/fonts/martian-mono-code.woff2')], weight: '100 800', stretch: '75% 112.5%', style: 'normal' },
        ],
      },
    },
    {
      provider: fontProviders.google(),
      name: 'DM Sans',
      cssVariable: '--font-body',
      weights: [300],
      styles: ['normal'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
  ],
  // astro-embed turns bare URLs into embeds via a remark plugin, which only the
  // unified processor runs (Astro 7 defaults to Sätteri).
  // rehype-unwrap-images drops the <p> Markdown wraps around a standalone
  // image, so PostImage can render a <figure> (not valid inside a <p>).
  markdown: { processor: unified(), rehypePlugins: [rehypeUnwrapImages] },
  // src/content is symlinked locally; resolve imports injected into posts
  // (e.g. astro-embed) from this project's node_modules, not the symlink target.
  vite: { resolve: { preserveSymlinks: true } },
});
