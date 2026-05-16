/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: "src",
  testRegex: ".*\\.spec\\.ts$",
  transform: {
    "^.+\\.ts$": "ts-jest",
  },
  collectCoverageFrom: ["**/*.ts", "!**/*.module.ts", "!**/main.ts"],
  coverageDirectory: "../coverage",
  testEnvironment: "node",
  moduleNameMapper: {
    "^@campaignos/shared$": "<rootDir>/../../../packages/shared/src/index.ts",
    "^@campaignos/db$": "<rootDir>/../../../packages/db/src/index.ts",
    "^@campaignos/agents$": "<rootDir>/../../../packages/agents/src/index.ts",
  },
};
