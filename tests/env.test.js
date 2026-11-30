import test from "node:test";
import assert from "node:assert/strict";
import { validateEnv } from "../src/config/env.js";

test("environment validation requires secrets and external service credentials", () => {
    const keys = [
        "MONGODB_URI", "JWT_SECRET", "TWO_FACTOR_API_KEY",
        "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET",
        "PORT", "NODE_ENV", "CLIENT_URL", "COOKIE_SAME_SITE"
    ];
    const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
    try {
        for (const key of keys) delete process.env[key];
        assert.throws(() => validateEnv(), /Missing required environment variables/);
        process.env.MONGODB_URI = "mongodb://localhost/test";
        process.env.JWT_SECRET = "x".repeat(40);
        process.env.TWO_FACTOR_API_KEY = "test";
        process.env.CLOUDINARY_CLOUD_NAME = "test";
        process.env.CLOUDINARY_API_KEY = "test";
        process.env.CLOUDINARY_API_SECRET = "test";
        process.env.NODE_ENV = "production";
        process.env.CLIENT_URL = "http://example.com";
        assert.throws(() => validateEnv(), /exact origins/);
        process.env.CLIENT_URL = "https://example.com";
        assert.doesNotThrow(() => validateEnv());
    } finally {
        for (const key of keys) {
            if (previous[key] === undefined) delete process.env[key];
            else process.env[key] = previous[key];
        }
    }
});
