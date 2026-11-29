import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['tests/customer-web/**/*.test.ts'] } });
