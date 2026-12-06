const mongoose = require("mongoose");

const FoodCategorySchema = new mongoose.Schema(
  {
    CategoryName: { type: String, required: true, trim: true },
  },
  { collection: "foodCategory" },
);

module.exports = mongoose.model("FoodCategory", FoodCategorySchema);
