import { defineConfig } from 'vitest/config';

// Deliberately narrow scope: unit tests for the pure logic in src/lib and
// src/types (schema validation, position/scale resolvers, beat-duration
// math). No jsdom/React rendering setup here — that's a separate, heavier
// investment (component/Remotion-frame tests) that can build on this once
// the plain-function coverage below is in place.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
