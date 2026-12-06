const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

// Returns [foodItems, foodCategories], read fresh from the database.
async function sendFoodData(req, res) {
  try {
    const [foodItems, foodCategories] = await Promise.all([
      mongoose.connection.collection("food_items").find({}).toArray(),
      mongoose.connection.collection("foodCategory").find({}).toArray(),
    ]);
    res.json([foodItems, foodCategories]);
  } catch (error) {
    console.error("Error loading food data:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
}

router.get("/foodData", sendFoodData);
router.post("/foodData", sendFoodData); // kept for older clients

module.exports = router;
