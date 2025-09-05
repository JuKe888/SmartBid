// CartContext.tsx
import React, { createContext, ReactNode, useContext, useState } from "react";

// 👇 A simplified CartItem type just for the cart
export type CartItem = {
  id: string;
  name: string;
  price: number;                // always a number in cart
  image: string;
  source?: "listing" | "bid";   // where it came from
  quantity: number;             // how many
};

type CartContextType = {
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  updateCartItemQuantity: (id: string, quantity: number) => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // ✅ Add item to cart
  const addToCart = (item: Omit<CartItem, "quantity">) => {
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.id === item.id);

      if (existingItem) {
        // Bids should stay single (quantity doesn’t increase)
        if (existingItem.source === "bid") return prevItems;

        // Otherwise increment quantity
        return prevItems.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }

      // New item: add with quantity = 1
      return [...prevItems, { ...item, quantity: 1 }];
    });
  };

  // ✅ Remove item completely
  const removeFromCart = (id: string) => {
    setCartItems((prevItems) => prevItems.filter((i) => i.id !== id));
  };

  // ✅ Clear all
  const clearCart = () => {
    setCartItems([]);
  };

  // ✅ Update quantity
  const updateCartItemQuantity = (id: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(id);
      return;
    }

    setCartItems((prevItems) =>
      prevItems.map((i) =>
        i.id === id ? { ...i, quantity } : i
      )
    );
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        clearCart,
        updateCartItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
