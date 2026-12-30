/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  extends: ["@repo/eslint-config/next.js"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: true,
  },
  // The base rule wrongly reports parameter names in TypeScript types.
  rules: { "no-unused-vars": "off" },
};
