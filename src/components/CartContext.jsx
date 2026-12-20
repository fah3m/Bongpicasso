import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "bp-cart";

export const parsePrice = (p) =>
  Number(String(p ?? "").replace(/[^\d.]/g, "")) || 0;

export const currencyOf = (p) =>
  (String(p ?? "").match(/^[^\d]*/)?.[0] || "").trim();

export function formatMoney(n, currency = "") {
  const sep = /[a-z]/i.test(currency) ? " " : "";
  return `${currency}${sep}${n.toLocaleString("en-IN")}`;
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(raw) ? raw.filter((i) => i && i.id != null) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items]);

  // Every piece is one-of-one, so a piece can only be in the cart once.
  const addItem = useCallback((product) => {
    setItems((prev) =>
      prev.some((i) => i.id === product.id)
        ? prev
        : [
            ...prev,
            {
              id: product.id,
              name: product.name,
              price: parsePrice(product.price),
              priceLabel: String(product.price ?? ""),
              currency: currencyOf(product.price),
            },
          ],
    );
    setIsOpen(true);
  }, []);

  const removeItem = useCallback(
    (id) => setItems((prev) => prev.filter((i) => i.id !== id)),
    [],
  );

  const clear = useCallback(() => setItems([]), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({
      items,
      isOpen,
      count: items.length,
      total: items.reduce((n, i) => n + i.price, 0),
      allPriced: items.length > 0 && items.every((i) => i.price > 0),
      currency: items[0]?.currency || "",
      has: (id) => items.some((i) => i.id === id),
      addItem,
      removeItem,
      clear,
      open,
      close,
    }),
    [items, isOpen, addItem, removeItem, clear, open, close],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
