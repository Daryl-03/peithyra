import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3210";

export default defineConfig({
    testDir: "./e2e",
    testMatch: "**/*.pw.ts",
    use: {
        baseURL,
        isMobile: true,
        hasTouch: true,
        viewport: { width: 360, height: 691 },
        launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    },
    webServer: {
        command: "node e2e/server.mjs",
        port: 3210,
        env: {
            HOSTNAME: "127.0.0.1",
            PORT: "3210",
            KINDE_ISSUER_URL: "https://test.example.invalid",
            KINDE_CLIENT_ID: "test",
            KINDE_CLIENT_SECRET: "test",
            KINDE_SITE_URL: baseURL,
            KINDE_POST_LOGIN_REDIRECT_URL: `${baseURL}/api/auth/complete`,
            KINDE_POST_LOGOUT_REDIRECT_URL: baseURL,
        },
    },
});
