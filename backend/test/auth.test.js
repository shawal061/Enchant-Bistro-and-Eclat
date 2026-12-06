const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { setup, teardown, signedInAgent, request } = require("./helpers");

describe("auth", () => {
  let app;
  before(async () => ({ app } = await setup()));
  after(teardown);

  it("rejects weak passwords with a helpful message", async () => {
    const res = await request(app)
      .post("/api/createuser")
      .send({ name: "Someone", email: "weak@example.com", password: "abc", location: "Ctg" });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /at least 8 characters/);
  });

  it("signs up, sets an httpOnly cookie and never returns the token", async () => {
    const res = await request(app).post("/api/createuser").send({
      name: "Cookie User",
      email: "Cookie@Example.com",
      password: "password1",
      location: "Ctg",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.authToken, undefined);
    const cookie = res.headers["set-cookie"][0];
    assert.match(cookie, /^token=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
  });

  it("stores emails lowercased and blocks duplicates in any case", async () => {
    const res = await request(app).post("/api/createuser").send({
      name: "Cookie User",
      email: "COOKIE@example.com",
      password: "password1",
      location: "Ctg",
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /already exists/);
  });

  it("logs in case-insensitively and reports the user on /me", async () => {
    const agent = request.agent(app);
    const login = await agent
      .post("/api/loginuser")
      .send({ email: "cookie@EXAMPLE.com", password: "password1" });
    assert.equal(login.status, 200);
    const me = await agent.get("/api/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.user.name, "Cookie User");
    assert.equal(me.body.user.isAdmin, false);
    assert.equal(me.body.user.email, "cookie@example.com"); // prefills the checkout form
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    const wrong = await request(app)
      .post("/api/loginuser")
      .send({ email: "cookie@example.com", password: "nope12345" });
    const unknown = await request(app)
      .post("/api/loginuser")
      .send({ email: "ghost@example.com", password: "nope12345" });
    assert.equal(wrong.status, 400);
    assert.deepEqual(wrong.body, unknown.body);
  });

  it("logs out", async () => {
    const agent = await signedInAgent(app, { email: "bye@example.com" });
    assert.equal((await agent.get("/api/me")).body.user.name, "Test User");
    await agent.post("/api/logout");
    const me = await agent.get("/api/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.user, null);
  });

  it("rejects forged tokens", async () => {
    const jwt = require("jsonwebtoken");
    const forged = jwt.sign({ user: { id: "507f1f77bcf86cd799439011" } }, "some-other-secret");
    const res = await request(app).get("/api/order-history").set("Cookie", `token=${forged}`);
    assert.equal(res.status, 401);
  });

  it("sets security headers", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
  });
});

describe("login rate limit", () => {
  let app;
  before(async () => ({ app } = await setup({ rateLimits: { authLimit: 3, apiLimit: 1000 } })));
  after(teardown);

  it("returns 429 after too many attempts", async () => {
    const statuses = [];
    for (let i = 0; i < 4; i++) {
      const res = await request(app)
        .post("/api/loginuser")
        .send({ email: "x@example.com", password: "wrong" });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses, [400, 400, 400, 429]);
  });
});
