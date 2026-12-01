import { describe, expect, it } from 'vitest';
import manifest from '../../src/manifest.json';

type ContentScript = {
  matches?: unknown;
  js?: unknown;
  run_at?: unknown;
  world?: unknown;
  all_frames?: unknown;
};

describe('ChatGPT document-start manifest entry', () => {
  it('declares one ordered MAIN-world document-start entry and requires Chrome 111+', () => {
    const contentScripts = manifest.content_scripts as ContentScript[];
    const entry = contentScripts.find(
      script =>
        Array.isArray(script.js) &&
        script.js.includes('src/content/capture/chatgpt-document-start.ts')
    );

    expect(manifest.minimum_chrome_version).toBe('111');
    expect(entry).toEqual({
      matches: ['https://chatgpt.com/*'],
      js: [
        'src/content/capture/chatgpt-document-start.ts',
        'src/content/capture/dots-schema-document-start.ts',
      ],
      run_at: 'document_start',
      world: 'MAIN',
    });
    expect(entry).not.toHaveProperty('all_frames');
    expect(
      contentScripts.filter(
        script =>
          script.run_at === 'document_start' &&
          script.world === 'MAIN' &&
          Array.isArray(script.matches) &&
          script.matches.includes('https://chatgpt.com/*')
      )
    ).toHaveLength(1);
  });

  it('retains the established normal content-script entry separately', () => {
    const contentScripts = manifest.content_scripts as ContentScript[];
    const normalEntry = contentScripts.find(
      script => Array.isArray(script.js) && script.js.includes('src/content/index.ts')
    );

    expect(normalEntry).toMatchObject({
      run_at: 'document_idle',
      matches: expect.arrayContaining(['https://chatgpt.com/*']),
      js: ['src/content/index.ts'],
    });
  });

  it('runs one separate top-frame isolated birth witness before the ordered MAIN entry', () => {
    const scripts = manifest.content_scripts as ContentScript[];
    const witness = {
      matches: ['https://chatgpt.com/*'],
      js: ['src/content/capture/chatgpt-scope-schema-birth.iife.ts'],
      run_at: 'document_start',
      world: 'ISOLATED',
      all_frames: false,
    };
    const isolated = scripts.filter(
      script =>
        script.run_at === 'document_start' &&
        script.world === 'ISOLATED' &&
        Array.isArray(script.matches) &&
        script.matches.includes('https://chatgpt.com/*')
    );
    expect(isolated).toEqual([witness]);
    expect(scripts.indexOf(isolated[0])).toBeLessThan(
      scripts.findIndex(
        script =>
          Array.isArray(script.js) &&
          script.js.includes('src/content/capture/chatgpt-document-start.ts')
      )
    );
  });
});
