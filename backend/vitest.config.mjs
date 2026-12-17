export default {
  test: {
    globalSetup: ['./tests/globalSetup.js'],
    fileParallelism: false,
    testTimeout: 20000,
    reporters: ['verbose', 'json', 'junit'],
    outputFile: { json: './test-results/vitest.json', junit: './test-results/junit.xml' },
  },
};
