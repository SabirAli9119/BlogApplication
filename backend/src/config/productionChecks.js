// Takes the env object as a parameter, so it is easy to test.
export const assertProductionConfig = (env) => {
  if (!env.isProd) return;

  const problems = [];
  if (!env.clientUrl.startsWith("https://")) problems.push("CLIENT_URL must be an https:// address");
  if (!env.serverUrl.startsWith("https://")) problems.push("SERVER_URL must be an https:// address");
  if (env.jwt.accessSecret.length < 32 || env.jwt.refreshSecret.length < 32) {
    problems.push("JWT secrets must be at least 32 characters long");
  }
  if (env.jwt.accessSecret === env.jwt.refreshSecret) {
    problems.push("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
  }
  if (!(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret)) {
    problems.push("Cloudinary must be configured (image uploads)");
  }
  if (!env.smtp.host) problems.push("SMTP must be configured so emails can be sent");
  if (!env.requireEmailVerification) problems.push("REQUIRE_EMAIL_VERIFICATION must be true");
  if (env.bcryptRounds < 10) problems.push("BCRYPT_ROUNDS must be at least 10");

  if (problems.length) throw new Error(`Unsafe production configuration:\n- ${problems.join("\n- ")}`);
};