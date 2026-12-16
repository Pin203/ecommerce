import React, { useEffect, useState } from 'react';
import axios from 'axios';

import Header from '../../../components/client/headers/header';
import Footer from '../../../components/client/footer/footer';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../../pages/client/cart/CartContext';
import './CartPage.css';
import { watchCatalog } from '../../../services/catalogRequests';

const CartPage = () => {

  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);

  // Map để lưu màu và size theo id_product
  const [colorsMap, setColorsMap] = useState({});
  const [sizesMap, setSizesMap] = useState({});

  const LARAVEL_API_URL = process.env.REACT_APP_LARAVEL_API_URL;
  const { cartItems, cartTotal: total, fetchCart, editCart, cartError, cartBusy } = useCart();
  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : null;
  const userId = user?.id_user || user?.id || null;
  const navigate = useNavigate();

  const getFullImageUrl = (relativePath) => {
    if (!relativePath) {
      return 'https://placehold.co/60x60';
    }
    const BASE_URL = process.env.REACT_APP_LARAVEL_API_URL;
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      return relativePath;
    }
    const cleanedBaseUrl = BASE_URL ? (BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL) : '';
    const cleanedRelativePath = relativePath.startsWith('/') ? relativePath.substring(1) : relativePath;
    return cleanedBaseUrl ? `${cleanedBaseUrl}/${cleanedRelativePath}` : 'https://placehold.co/60x60';
  };

  useEffect(() => {
    if (userId) fetchCart({ reuse: true });
  }, [fetchCart, userId]);

  useEffect(() => {
    const ids = new Set(cartItems.map(item => item.id_product).filter(Boolean));
    const stops = [];
    for (const id of ids) {
      for (const [type, update] of [['colors', setColorsMap], ['sizes', setSizesMap]]) {
        const save = values => update(prev => ({ ...prev, [id]: values }));
        stops.push(watchCatalog('products/' + id + '/' + type, undefined, save, () => save([])));
      }
    }
    return () => stops.forEach(stop => stop());
  }, [cartItems]);

  const cartUrl = LARAVEL_API_URL + '/api/cart/';
  const updateQuantity = (id, quantity) => {
    if (quantity < 1) return;
    editCart(() => axios.put(cartUrl + id, { quantity }, { timeout: 12000 }))
      .catch(error => showTempMessage(error.message));
  };

  const handleRemove = id => {
    editCart(() => axios.delete(cartUrl + id, { timeout: 12000 }))
      .catch(error => showTempMessage(error.message));
  };

  const handleClearCart = () => {
    if (!userId || !cartItems.length) return;
    editCart(() => axios.delete(cartUrl + 'clear/' + userId, { timeout: 12000 }), true)
      .catch(error => showTempMessage(error.message));
  };

  const showTempMessage = (msg) => {
    setMessage(msg);
    setShowMessage(true);
    setTimeout(() => setShowMessage(false), 3000);
  };

  const formatCurrency = (value) => {
    return Number(value || 0).toLocaleString('vi-VN') + 'đ';
  };

  const handleCheckout = () => {
    navigate('/thanhtoan');
  };

  const handleContinueShopping = () => {
    navigate('/products');
  };

  if (!userId) {
    return (
      <>
        <Header />
        <section className="empty-bag">
          <h1>Giỏ hàng của bạn</h1>
          <p>Đăng nhập để xem những đôi giày bạn đã chọn.</p>
          <Link to="/dangnhap">Đăng nhập</Link>
          <Link to="/products">Tiếp tục mua sắm</Link>
        </section>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />

      {showMessage && (
        <div style={{
          position: 'fixed',
          top: '40%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: '#333',
          color: '#fff',
          padding: '16px 32px',
          borderRadius: '8px',
          zIndex: 9999,
          fontSize: '18px',
          textAlign: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
        }}>
          {message}
        </div>
      )}

      <div className="cart-wrapper">
        <h2 className="cart-title">Giỏ Hàng</h2>

        {cartError ? (
          <p role="alert">{cartError} <button disabled={cartBusy} onClick={() => fetchCart()}>Thử lại</button></p>
        ) : cartBusy && cartItems.length === 0 ? (
          <p role="status">Đang tải giỏ hàng…</p>
        ) : cartItems.length === 0 ? (
          <p className="cart-empty">Giỏ hàng của bạn đang trống.</p>
        ) : (
          <div className="cart-grid">
            <div className="cart-left">
              <table className="cart-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Số lượng</th>
                    <th>Đơn giá</th>
                    <th>Tạm tính</th>
                  </tr>
                </thead>
                <tbody>
                  {cartItems.map((item) => (
                    <tr key={item.id_cart}>
                      <td>
                        <div className="cart-product">
                          <img
                            src={getFullImageUrl(item.img)}
                            alt={item.name}
                          />
                          <div>
                            <p className="cart-name">{item.name}</p>
                            <p className="cart-desc">
                              {/* Lấy màu và size từ state */}
                              Màu: {colorsMap[item.id_product]?.[0]?.color_name || '...'} / 
                              Size: {sizesMap[item.id_product]?.[0]?.size_name || '...'}
                            </p>
                            <button
                              className="cart-remove" disabled={cartBusy}
                              onClick={() => handleRemove(item.id_cart)}
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="cart-qty">
                          <button disabled={cartBusy} onClick={() => updateQuantity(item.id_cart, item.quantity - 1)}>−</button>
                          <span>{item.quantity}</span>
                          <button disabled={cartBusy} onClick={() => updateQuantity(item.id_cart, item.quantity + 1)}>+</button>
                        </div>
                      </td>
                      <td className="text-right">{formatCurrency(item.price)}</td>
                      <td className="text-right bold">
                        {formatCurrency((Number(item.price) || 0) * (Number(item.quantity) || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="cart-actions">
                <button className="btn-outline" onClick={handleContinueShopping}>
                  ← Tiếp tục xem sản phẩm
                </button>
                <button className="btn-remove-all" disabled={cartBusy} onClick={handleClearCart}>
                  Xóa rỗng giỏ hàng
                </button>
              </div>
            </div>

            <div className="cart-summary">
  <h3>Tổng cộng</h3>

  {/* Hiển thị danh sách sản phẩm và tạm tính */}
  {cartItems.map((item) => (
    <div key={item.id_cart} className="summary-line">
      <span>{item.name} × {item.quantity}</span>
      <span>{formatCurrency(item.price * item.quantity)}</span>
    </div>
  ))}

  <hr />

  {/* Tổng tiền */}
  <div className="summary-line total">
    <span><b>Tổng tiền</b></span>
    <span><b>{formatCurrency(total)}</b></span>
  </div>

  <button className="btn-checkout" disabled={cartBusy} onClick={handleCheckout}>
    Thanh toán
  </button>
</div>

          </div>
        )}
      </div>

      <Footer />
    </>
  );
};

export default CartPage;
