import { useState } from "react";
import { Modal } from "react-bootstrap";
import { Minus, Plus } from "lucide-react";
import DishImage from "./DishImage";
import { sizesOf, sizeLabel } from "./sizes";
import { formatPrice } from "../../format";

export const MAX_QTY = 50;

// Dish details: pick a size and quantity, then add to the cart.
// Full-width bottom sheet on phones, centered dialog on larger screens.
export default function ItemDialog({ item, onClose, onAdd }) {
  const sizes = item ? sizesOf(item) : [];
  const [size, setSize] = useState(sizes[0]?.size);
  const [qty, setQty] = useState(1);

  if (!item) return null;
  const unitPrice = sizes.find((s) => s.size === size)?.price ?? 0;

  const submit = (event) => {
    event.preventDefault();
    onAdd({ item, size, qty, unitPrice });
  };

  return (
    <Modal
      show
      onHide={onClose}
      centered
      dialogClassName="sheet-dialog"
      aria-labelledby="dish-title"
    >
      <form onSubmit={submit}>
        <div className="sheet-media">
          <DishImage src={item.img} alt="" className="sheet-img" />
          <button
            type="button"
            className="btn-close sheet-close"
            aria-label="Close"
            onClick={onClose}
          />
        </div>
        <Modal.Body className="sheet-body">
          <h2 id="dish-title" className="h3 mb-2">
            {item.name}
          </h2>
          {item.description && <p className="text-muted-ink">{item.description}</p>}

          {sizes.length > 1 && (
            <fieldset className="mt-4">
              <legend className="option-legend">Size</legend>
              <div className="option-list">
                {sizes.map((s) => (
                  <label key={s.size} className={`option ${s.size === size ? "is-selected" : ""}`}>
                    <input
                      type="radio"
                      name="size"
                      value={s.size}
                      checked={s.size === size}
                      onChange={() => setSize(s.size)}
                      className="form-check-input mt-0"
                    />
                    <span className="option-name">{sizeLabel(s.size)}</span>
                    <span className="price">{formatPrice(s.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </Modal.Body>
        <div className="sheet-footer">
          <div className="stepper" role="group" aria-label="Quantity">
            <button
              type="button"
              className="btn btn-icon btn-outline-dark"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
            >
              <Minus size={18} aria-hidden />
            </button>
            <output className="stepper-value" aria-live="polite">
              {qty}
            </output>
            <button
              type="button"
              className="btn btn-icon btn-outline-dark"
              onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
              disabled={qty >= MAX_QTY}
              aria-label="Increase quantity"
            >
              <Plus size={18} aria-hidden />
            </button>
          </div>
          <button type="submit" className="btn btn-primary btn-lg flex-grow-1 btn-split">
            <span>Add to cart</span>
            <span className="price">{formatPrice(unitPrice * qty)}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
