const express = require("express");
const FoodItem = require("../models/FoodItem");
const FoodCategory = require("../models/FoodCategory");
const router = express.Router();

// Returns [foodItems, foodCategories], read fresh from the database.
async function sendFoodData(req, res) {
  try {
    const [foodItems, foodCategories] = await Promise.all([
      FoodItem.find({}).lean(),
      FoodCategory.find({}).lean(),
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
