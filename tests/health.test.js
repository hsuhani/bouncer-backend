import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";

test("health endpoint responds without database access", async () => {
    const server = http.createServer(app);
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    try {
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/health`);
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { success: true, status: "ok" });
    } finally {
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
});

test("authentication and validation routes are mounted and reject invalid input", async () => {
    const server = http.createServer(app);
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    try {
        const address = server.address();
        const base = `http://127.0.0.1:${address.port}`;
        const invalidLogin = await fetch(`${base}/api/auth/login`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({})
        });
        assert.equal(invalidLogin.status, 400);

        const protectedRoute = await fetch(`${base}/api/recruiter/jobs`);
        assert.equal(protectedRoute.status, 401);
    } finally {
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
});
