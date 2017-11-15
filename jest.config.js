module.exports = {
  transform: {
    "^.+\\.tsx?$": "ts-jest/preprocessor.js",
  },
  testRegex: "(/__tests__/.*|(\\.|/)(test|spec))\\.(jsx?|tsx?)$",
  testPathIgnorePatterns: ["/node_modules/", "/dist/"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
  testEnvironment: "node",
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/**/__tests__/**",
    "!**/*.d.ts",
  ],
  coverageDirectory: "coverage",
  mapCoverage: true,
};
