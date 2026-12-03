const config = {
  preset: 'ts-jest',
  testEnvironment: '<rootDir>/tests/live/environment.cjs',
  // Live tests need the real SDK: __mocks__ would swap in the fake one, and
  // worktrees under .claude carry duplicate copies of those mocks.
  modulePathIgnorePatterns: ['<rootDir>/__mocks__/', '<rootDir>/.claude/'],
  maxWorkers: 1,
  testTimeout: 150_000,
  collectCoverage: false,
  testMatch: ['<rootDir>/tests/live/**/*.test.ts'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '^@/tests/(.*)$': '<rootDir>/tests/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.(ts|tsx)$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
        },
      },
    ],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
};

module.exports = config;
