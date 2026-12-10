module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/e2e/**/*.spec.ts'],
  testTimeout: 90000,
  maxWorkers: 1,
  reporters: [
    'default',
    [
      'jest-html-reporter',
      {
        pageTitle: 'Reporte E2E - INTIS Vault',
        outputPath: 'e2e/reports/reporte-e2e.html',
        includeFailureMsg: true,
        includeConsoleLog: true,
        sort: 'status',
      },
    ],
  ],
};