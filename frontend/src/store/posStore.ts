import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface PosItem {
  id: number;
  name: string;
  barcode?: string | null;
  sell_price: number;
  quantity: number;
}

export interface CartItem extends PosItem {
  cartQuantity: number;
}

interface PosState {
  cart: CartItem[];
  addItem: (item: PosItem) => void;
  increase: (id: number) => void;
  decrease: (id: number) => void;
  remove: (id: number) => void;
  clear: () => void;
}

export const usePosStore = create<PosState>()(
  persist(
    (set) => ({
      cart: [],
      addItem: (item) =>
        set((state) => {
          const exists = state.cart.find((cartItem) => cartItem.id === item.id);
          if (exists) {
            return {
              cart: state.cart.map((cartItem) =>
                cartItem.id === item.id
                  ? { ...cartItem, cartQuantity: Math.min(cartItem.cartQuantity + 1, item.quantity) }
                  : cartItem,
              ),
            };
          }
          return { cart: [...state.cart, { ...item, cartQuantity: 1 }] };
        }),
      increase: (id) =>
        set((state) => ({
          cart: state.cart.map((item) =>
            item.id === id ? { ...item, cartQuantity: item.cartQuantity + 1 } : item,
          ),
        })),
      decrease: (id) =>
        set((state) => ({
          cart: state.cart
            .map((item) => (item.id === id ? { ...item, cartQuantity: item.cartQuantity - 1 } : item))
            .filter((item) => item.cartQuantity > 0),
        })),
      remove: (id) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== id),
        })),
      clear: () => set({ cart: [] }),
    }),
    { name: "pos-storage" },
  ),
);
