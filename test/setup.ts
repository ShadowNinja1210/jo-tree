try {
  process.loadEnvFile(".env");
} catch {
  // No .env: tests fall back to a local MongoDB.
}

// Never let tests touch real data or depend on the real token.
process.env.MONGODB_DB = "jotree_test";
process.env.JOTREE_API_TOKEN = "test-token";
process.env.JOTREE_PASSWORD = "test-password-only";
process.env.JOTREE_SESSION_SECRET = "test-session-secret-0123456789abcdef";
