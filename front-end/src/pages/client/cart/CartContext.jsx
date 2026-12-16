import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { recordLimit, remainingWait } from "../../../services/catalogRequests";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartError, setCartError] = useState('');
  const [reading, setReading] = useState(false);
  const [writing, setWriting] = useState(false);
  const state = useRef({});

  const clearCart = useCallback(() => {
    state.current = {};
    setCartItems([]);
    setCartError('');
    setReading(false);
    setWriting(false);
  }, []);

  const fetchCart = useCallback(({ reuse = false, refresh = false } = {}) => {
    const session = localStorage.getItem("user");
    let user;
    try { user = JSON.parse(session); } catch { return clearCart(); }
    const id = user?.id_user || user?.id;
    if (!id) return clearCart();
    if (session !== state.current.session) {
      clearCart();
      state.current.session = session;
    }
    const current = state.current;
    if (!refresh && current.pending) return current.pending;
    if (reuse && Date.now() - current.loaded < 5000) return;
    if (remainingWait()) {
      setCartError('Máy chủ đang giới hạn yêu cầu. Vui lòng chờ một lát.');
      return;
    }
    const token = user.token || localStorage.getItem('token');
    setReading(true);
    const request = axios.get(process.env.REACT_APP_LARAVEL_API_URL + '/api/cart/' + id, {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      timeout: 12000,
    }).then(({ data }) => {
      if (state.current !== current || current.pending !== request) return;
      const items = data.cart_items || data;
      if (!Array.isArray(items)) throw new Error('Invalid cart response');
      current.loaded = Date.now();
      setCartItems(items);
      setCartError('');
    }).catch(error => {
      if (state.current !== current || current.pending !== request) return;
      setCartError(recordLimit(error) ? 'Máy chủ đang giới hạn yêu cầu. Vui lòng chờ một lát.'
        : 'Không thể tải giỏ hàng.');
    }).finally(() => {
      if (current.pending === request) {
        current.pending = null;
        if (state.current === current) setReading(false);
      }
    });
    current.pending = request;
    return request;
  }, [clearCart]);

  // Serialize cart edits across route changes. Never retry a mutation automatically.
  const editCart = useCallback(async (send, clear = false) => {
    const current = state.current;
    if (current.busy || current.session !== localStorage.getItem('user')) return;
    if (remainingWait()) throw new Error('Vui lòng chờ ' + Math.ceil(remainingWait() / 1000) + ' giây rồi thử lại.');
    current.busy = true;
    setWriting(true);
    try {
      await send();
      if (current !== state.current || current.session !== localStorage.getItem('user')) return;
      current.loaded = 0;
      if (clear) clearCart();
      else await fetchCart({ refresh: true });
      return true;
    } catch (error) {
      const wait = recordLimit(error);
      if (wait) throw new Error('Vui lòng chờ ' + Math.ceil(wait / 1000) + ' giây rồi thử lại.');
      throw new Error(error.response?.data?.message || 'Không thể cập nhật giỏ hàng.');
    } finally {
      current.busy = false;
      if (current === state.current) setWriting(false);
    }
  }, [clearCart, fetchCart]);

  useEffect(() => {
    fetchCart({ reuse: true });
    const sync = event => {
      if (!event.key || event.key === 'user') fetchCart();
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [fetchCart]);

  let cartTotal = 0;
  let cartQuantity = 0;
  for (const item of cartItems) {
    const quantity = Number(item.quantity) || 0;
    cartQuantity += quantity;
    cartTotal += quantity * Number(item.product_detail?.gia || item.product?.final_price || item.price || 0);
  }

  return (
    <CartContext.Provider value={{ cartItems, cartTotal, cartQuantity, fetchCart, clearCart,
      editCart, cartError, cartBusy: reading || writing }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
