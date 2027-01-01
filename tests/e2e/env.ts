export const PORT = 3200;
export const CLOUDINARY_PORT = 3299;
export const BASE_URL = `http://localhost:${PORT}`;
export const FAKE_CLOUDINARY = `http://127.0.0.1:${CLOUDINARY_PORT}`;
export const CLOUDINARY_SECRET = "test-secret";
export const ADMIN = { email: "owner@example.com", password: "e2e-password-123" };
export const ADMIN_STATE = "test-results/admin-state.json";

export const SERVER_ENV = {
  DATABASE_URL: "file:./e2e.db",
  DATABASE_AUTH_TOKEN: "",
  CLOUDINARY_URL: `cloudinary://test-key:${CLOUDINARY_SECRET}@test-cloud?upload_prefix=${FAKE_CLOUDINARY}`,
  SITE_URL: BASE_URL,
  ADMIN_EMAIL: ADMIN.email,
  ADMIN_PASSWORD: ADMIN.password,
};
