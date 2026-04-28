import { test as base, expect, ConsoleMessage } from '@playwright/test';

export const test = base.extend({
  _attachConsole: [
    async ({ page }, use, testInfo) => {
      const lines: string[] = [];
      const onConsole = (msg: ConsoleMessage) => {
        lines.push(`[${msg.type()}] ${msg.text()}`);
      };
      page.on('console', onConsole);
      await use();
      page.off('console', onConsole);
      if (testInfo.status !== 'passed' && lines.length > 0) {
        await testInfo.attach('browser-console.txt', {
          body: lines.join('\n'),
          contentType: 'text/plain',
        });
      }
    },
    { auto: true },
  ],
});

export { expect };
