import { defineConfig } from 'vitest/config';

// base: './' — GitHub Pages'da /crm-sales-pipeline-kanban/ ostida ishlashi uchun
export default defineConfig({
  base: './',
  test: { environment: 'node' },
});
