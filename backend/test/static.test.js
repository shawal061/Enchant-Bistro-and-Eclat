const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

// Point the app at a fake front-end build (each test file runs in its own process)
const dist = fs.mkdtempSync(path.join(os.tmpdir(), "dist-"));
fs.writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>app</title>");
fs.mkdirSync(path.join(dist, "assets"));
fs.writeFileSync(path.join(dist, "assets", "app.js"), "console.log(1)");
process.env.FRONTEND_DIST = dist;

const { setup, teardown, request } = require("./helpers");

describe("serving the front end", () => {
  let app;
  before(async () => ({ app } = await setup()));
  after(async () => {
    await teardown();
    fs.rmSync(dist, { recursive: true, force: true });
  });

  it("serves built assets", async () => {
    const res = await request(app).get("/assets/app.js");
    assert.equal(res.status, 200);
  });

  it("serves index.html for client-side routes", async () => {
    for (const route of ["/", "/cart", "/admin"]) {
      const res = await request(app).get(route);
      assert.equal(res.status, 200, route);
      assert.match(res.text, /<title>app<\/title>/);
    }
  });

  it("still returns JSON 404s for unknown API routes", async () => {
    const res = await request(app).get("/api/nope");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("sends a content security policy that allows the map lookups", async () => {
    const res = await request(app).get("/");
    assert.match(res.headers["content-security-policy"], /connect-src 'self' https:\/\/nominatim/);
    // OpenStreetMap blocks map tiles requested without a Referer
    assert.equal(res.headers["referrer-policy"], "strict-origin-when-cross-origin");
  });
});
