const path = require("path");

/** @type {import('next').NextConfig} */
module.exports = {
  output: "standalone",
  experimental: {
    // monorepo: trace dependencies from the repository root
    outputFileTracingRoot: path.join(__dirname, "../../"),
  },
};
