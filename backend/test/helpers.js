// Shared setup: an in-memory MongoDB, a small menu and a fresh app per file.
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const request = require("supertest");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://placeholder/test"; // replaced below

let mongo;

const MENU = [
  {
    CategoryName: "Pizza",
    name: "Margherita",
    img: "",
    description: "Cheese",
    options: [{ regular: "200", large: "350" }],
  },
  {
    CategoryName: "Starter",
    name: "Spring Roll",
    img: "",
    description: "Crispy",
    options: [{ half: "80", full: "150" }],
  },
];

async function setup({ rateLimits } = {}) {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const FoodItem = require("../models/FoodItem");
  const FoodCategory = require("../models/FoodCategory");
  const items = await FoodItem.insertMany(MENU);
  await FoodCategory.insertMany([{ CategoryName: "Pizza" }, { CategoryName: "Starter" }]);
  const { createApp } = require("../app");
  const app = createApp({ rateLimits: rateLimits || { authLimit: 1000, apiLimit: 10000 } });
  return { app, items };
}

async function teardown() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

// Signs up a user and returns a supertest agent that keeps the session cookie.
async function signedInAgent(
  app,
  { email = "user@example.com", password = "password1", name = "Test User" } = {},
) {
  const agent = request.agent(app);
  const res = await agent
    .post("/api/createuser")
    .send({ name, email, password, location: "Chattogram" });
  if (res.status !== 200) throw new Error(`signup failed: ${JSON.stringify(res.body)}`);
  return agent;
}

async function makeAdmin(email) {
  const User = require("../models/User");
  await User.updateOne({ email }, { isAdmin: true });
}

const orderDetails = {
  address: "Gate 2, Chattogram",
  phone: "01700-000000",
  email: "user@example.com",
};

module.exports = { setup, teardown, signedInAgent, makeAdmin, orderDetails, request };
