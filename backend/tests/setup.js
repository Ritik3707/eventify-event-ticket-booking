
const dotenv = require("dotenv");
const path = require("path");

const testEnvPath = path.resolve(__dirname, "../.env.test");

const result = dotenv.config({
  path: testEnvPath,
  override: true,
  quiet: true,
});

if (result.error) {
  throw new Error("Unable to load .env.test");
}

// Ensure tests use the test environment
process.env.NODE_ENV = "test";

// Safety check: prevent tests from accessing production database
if (!process.env.DATABASE_URL?.includes("eventify_test")) {
  throw new Error(
    "Tests must run only against eventify_test database"
  );
}

console.log("Test database configured successfully.");
