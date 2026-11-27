module.exports = {
  preset: '@react-native/jest-preset',
  // Match Metro's extension order. App.tsx and app.json differ by case,
  // which Metro's file map preserves but Jest on macOS may not.
  moduleNameMapper: { '^\\.\\./App$': '<rootDir>/App.tsx' },
  moduleFileExtensions: [
    'js',
    'jsx',
    'json',
    'ts',
    'tsx',
    'mjs',
    'cjs',
    'node',
  ],
};
