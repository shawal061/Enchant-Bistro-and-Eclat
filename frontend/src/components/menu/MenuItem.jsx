import { Plus } from "lucide-react";
import DishImage from "./DishImage";
import { sizesOf } from "./sizes";
import { formatPrice } from "../../format";

// One dish in the menu list. The whole row opens the dish dialog.
export default function MenuItem({ item, onOpen }) {
  const sizes = sizesOf(item);
  const from = sizes[0]?.price ?? 0;
  const priceText = sizes.length > 1 ? `From ${formatPrice(from)}` : formatPrice(from);

  return (
    <article className="dish">
      <div className="dish-text">
        <h3 className="dish-name">{item.name}</h3>
        {item.description && <p className="dish-desc">{item.description}</p>}
        <p className="dish-price price">{priceText}</p>
      </div>
      <div className="dish-media">
        <DishImage src={item.img} alt="" className="dish-img" width="132" height="132" />
        <span className="dish-add" aria-hidden>
          <Plus size={18} strokeWidth={2.5} />
        </span>
      </div>
      {/* Covers the row so the whole card is one target */}
      <button
        type="button"
        className="dish-open"
        onClick={() => onOpen(item)}
        aria-label={`${item.name}, ${priceText}. Choose size and quantity`}
      />
    </article>
  );
}
