const mongoose = require("mongoose");

// A menu item. `options` keeps the original data shape: an array holding one
// object that maps size names to prices, e.g. [{ half: "130", full: "220" }].
const FoodItemSchema = new mongoose.Schema(
  {
    CategoryName: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    img: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    options: {
      type: [mongoose.Schema.Types.Mixed],
      validate: {
        validator(value) {
          const sizes = value && value[0];
          if (!sizes || typeof sizes !== "object") return false;
          const entries = Object.entries(sizes);
          return (
            entries.length > 0 &&
            entries.every(
              ([size, price]) =>
                size.trim() !== "" && Number.isFinite(Number(price)) && Number(price) >= 0,
            )
          );
        },
        message: "Add at least one size with a valid price.",
      },
    },
  },
  { collection: "food_items" },
);

module.exports = mongoose.model("FoodItem", FoodItemSchema);
