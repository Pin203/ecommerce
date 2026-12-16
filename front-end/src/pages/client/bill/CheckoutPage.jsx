import { readWithCooldown } from '../../../services/catalogRequests';
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../../../pages/client/cart/CartContext";
import axios from "axios";
import Swal from "sweetalert2";
import { apiUrl } from "../../../services/urls";
import "./CheckoutPage.css";

axios.defaults.withCredentials = true;

const CheckoutPage = () => {
  const { productId } = useParams();
  const { state } = useLocation();
  const quantity = Number.isSafeInteger(state?.quantity) && state.quantity > 0 ? state.quantity : 1;
  return <CheckoutForm key={`${productId}-${quantity}`} productId={productId} quantity={quantity} />;
};

const CheckoutForm = ({ productId, quantity }) => {
  const navigate = useNavigate();
  const { cartItems = [], cartTotal = 0, fetchCart, clearCart } = useCart();
  const SHIPPING_FEE = 30000;


  const [shippingInfo, setShippingInfo] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    note: "",
    voucher: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [singleProduct, setSingleProduct] = useState(null);

  // Voucher
  const subtotal = productId ? (singleProduct?.price ?? 0) * quantity : cartTotal;
  const [applying, setApplying] = useState(false);
  const [voucherError, setVoucherError] = useState("");
  const [voucherInfo, setVoucherInfo] = useState(null);

  const voucherApplied = voucherInfo?.total === subtotal && voucherInfo?.code === shippingInfo.voucher.trim();
  const discount = voucherApplied ? Number(voucherInfo.discount) : 0;

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const id = user?.id_user || user?.id;
  const token = localStorage.getItem("token");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const fetchUserInfo = async () => {
      try {
        const res = await readWithCooldown(`${apiUrl}/cart/user-info/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }, controller.signal);

        if (active && res.data) {
          setShippingInfo((prev) => ({
            ...prev,
            name: prev.name || res.data.name || "",
            phone: prev.phone || res.data.dienthoai || "",
            email: prev.email || res.data.email || "",
            address: prev.address || res.data.diachi || "",
          }));
        }
      } catch (err) {
        if (!active) return;
        console.error("Lỗi lấy thông tin user:", err);
      }
    };

    const fetchSingleProduct = async (id) => {
      setLoading(true);
      try {
        const res = await readWithCooldown(`${apiUrl}/product/${id}`, {}, controller.signal);
        const productData = res.data.product;
        if (!active) return;
        const detail = productData.other_details?.[0];
        if (!detail || !(Number(detail.sl) >= quantity)) {
          Swal.fire("Không đủ hàng", "Vui lòng chọn lại số lượng.", "warning");
          navigate(`/product/${id}`, { replace: true });
          return;
        }
        const singleItem = {
          id_productdetail: detail.id_product_detail,
          name: productData.name,
          img: productData.img,
          price: productData.final_price,
          quantity,
        };
        setSingleProduct(singleItem);
      } catch (err) {
        if (!active) return;
        console.error("Lỗi lấy thông tin sản phẩm:", err);
        Swal.fire("Không thể tải thông tin sản phẩm. Vui lòng thử lại.");
        navigate("/");
      } finally {
        if (active) setLoading(false);
      }
    };

    if (!id) {
      Swal.fire("Bạn cần đăng nhập để thanh toán");
      navigate("/dangnhap");
      return;
    }
    const timer = setTimeout(() => {
      fetchUserInfo();
      if (productId) fetchSingleProduct(productId);
      else fetchCart();
    }, 100);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, token, productId, quantity, navigate, fetchCart]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "voucher") {
      setVoucherInfo(null);
      setVoucherError("");
    }
    setShippingInfo((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!shippingInfo.name || !shippingInfo.phone || !shippingInfo.address) {
      Swal.fire("Vui lòng nhập đầy đủ thông tin giao hàng!");
      return false;
    }
    if (!productId && cartItems.length === 0) {
      Swal.fire("Giỏ hàng của bạn đang trống!");
      return false;
    }
    if (productId && !singleProduct) {
      Swal.fire("Đang tải thông tin sản phẩm, vui lòng đợi.");
      return false;
    }
    return true;
  };

  const applyVoucher = async () => {
    const code = shippingInfo.voucher.trim();
    setVoucherInfo(null);
    if (!code) {
      setVoucherError("Vui lòng nhập mã giảm giá");
      return;
    }
    setApplying(true);
    setVoucherError("");
    try {
      const { data } = await axios.post(
        `${apiUrl}/vouchers/apply`,
        { code, total: subtotal },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.success) {
        setVoucherInfo({ code, total: subtotal, discount: data.discount || 0 });
      } else {
        setVoucherError(data.message || "Mã giảm giá không hợp lệ");
      }
    } catch (error) {
      setVoucherError(error.response?.data?.message || "Không thể áp dụng voucher");
    } finally {
      setApplying(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) return;
    if (shippingInfo.voucher.trim() && !voucherApplied) {
      setVoucherError("Hãy áp dụng hoặc xóa mã giảm giá trước khi đặt hàng.");
      return;
    }

    let productsToOrder;

    if (productId && singleProduct) {
      productsToOrder = [
        {
          product_id: singleProduct.id_productdetail,
          quantity: singleProduct.quantity,
          price: singleProduct.price,
        },
      ];
    } else if (cartItems.length > 0) {
      productsToOrder = cartItems.map((item) => ({
        product_id: item.id_productdetail || item.product_id || item.id,
        quantity: item.quantity,
        price: item.price,
      }));
    } else {
      Swal.fire("Không có sản phẩm nào để đặt hàng.");
      return;
    }

    const totalAmount = subtotal - discount + SHIPPING_FEE;

    try {
      setLoading(true);

      const payload = {
        products: productsToOrder,
        phone: shippingInfo.phone,
        address: shippingInfo.address,
        payment_id: paymentMethod,
        total_price: totalAmount,
        voucher: voucherApplied ? voucherInfo.code : null,
      };

      const res = await axios.post(`${apiUrl}/bill/checkout`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 200 || res.status === 201) {
        const result = res.data;

        if (paymentMethod === "ZaloPay" && result.redirect_url) {
          window.location.href = result.redirect_url;
          return;
        }

        if (!productId) clearCart();

        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
          navigate("/my-orders");
        }, 2000);
      } else {
        Swal.fire("❌ Đặt hàng thất bại: " + (res.data.message || "Lỗi không xác định"));
      }
    } catch (error) {
      console.error("❌ Lỗi khi đặt hàng:", error);
      Swal.fire(
        "❌ Đã xảy ra lỗi khi xử lý đơn hàng: " +
          (error.response?.data?.message || error.message)
      );
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) =>
    `${Number(value).toLocaleString("vi-VN")}₫`;

  const itemsToDisplay = productId
    ? singleProduct
      ? [singleProduct]
      : []
    : cartItems;
  return (
    <div className="checkout-wrapper">
      <h2 style={{ textAlign: "center" }}>Thông Tin Thanh Toán</h2>

      <div className="checkout-grid">
        {/* Left */}
        <div className="checkout-left">
          <h3>Thông tin giao hàng</h3>
          <input name="name" placeholder="Họ và tên *" value={shippingInfo.name} onChange={handleChange} />
          <input name="phone" placeholder="Số điện thoại *" value={shippingInfo.phone} onChange={handleChange} />
          <input name="email" placeholder="Email" value={shippingInfo.email} onChange={handleChange} />
          <input name="address" placeholder="Địa chỉ *" value={shippingInfo.address} onChange={handleChange} />
          <textarea name="note" placeholder="Ghi chú" value={shippingInfo.note} onChange={handleChange} />

          {/* Voucher */}
          <div className="voucher-box">
            <input
              name="voucher"
              aria-label="Mã giảm giá"
              disabled={applying || loading}
              placeholder="Mã giảm giá"
              value={shippingInfo.voucher}
              onChange={handleChange}
            />
            <button type="button" onClick={applyVoucher} disabled={loading || applying || showSuccess}>
              {applying ? "Đang áp dụng..." : "Áp dụng"}
            </button>
          </div>
          {voucherError && <p style={{ color: "red" }}>{voucherError}</p>}
          {voucherApplied && voucherInfo && (
            <p style={{ color: "green" }}>
              ✅ Đã áp dụng voucher {voucherInfo.code} - Giảm {formatCurrency(voucherInfo.discount)}
            </p>
          )}

          <fieldset className="payment-options">
            <legend>Phương thức thanh toán</legend>
            {[
              { id: "COD", title: "Khi nhận hàng (COD)", hint: "Trả tiền cho người giao hàng",
                icon: "M3 5h18v14H3z M7 9h.1M17 15h.1M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0" },
              { id: "ZaloPay", title: "ZaloPay", hint: "Thanh toán qua ví điện tử",
                icon: "M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v15a2 2 0 0 0 2 2h15v-5M21 10h-6a3 3 0 0 0 0 6h6zM15 13h.1" },
            ].map(({ id, title, hint, icon }) => (
              <label key={id} className="payment-choice">
                <input type="radio" name="paymentMethod" value={id}
                  checked={paymentMethod === id} onChange={() => setPaymentMethod(id)} />
                <span className="payment-tile">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d={icon} />
                  </svg>
                  <span><strong>{title}</strong><small>{hint}</small></span>
                  <svg className="payment-check" aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </label>
            ))}
          </fieldset>
          <button className="btn-checkout" onClick={handlePlaceOrder} disabled={loading || applying || showSuccess}>
            {loading ? "Đang xử lý..." : "ĐẶT HÀNG"}
          </button>
        </div>

        {/* Right */}
        <div className="checkout-right">
          <h3>Thông Tin Đơn Hàng</h3>
          {itemsToDisplay.length > 0 ? (
            <>
              {itemsToDisplay.map((item) => (
               <div key={item.id_cart || item.id || item.id_productdetail} 
     className="checkout-item">
  <div className="item-info">
    <span className="item-name">{item.name}</span>
    <span className="item-qty">Số lượng:  {item.quantity}</span>
  </div>
  <span className="item-price">{formatCurrency(item.price * item.quantity)}</span>
</div>



              ))}
              <div className="checkout-summary">
                <div>
                  <span>Tạm tính:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>

                {discount > 0 && (
                  <div>
                    <span>Giảm giá:</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}

                <div>
                  <span>Phí vận chuyển:</span>
                  <span>{formatCurrency(SHIPPING_FEE)}</span>
                </div>

                <div className="checkout-total">
                  <strong>Tổng tiền:</strong>
                  <strong>
                    {formatCurrency(subtotal - discount + SHIPPING_FEE)}
                  </strong>
                </div>
              </div>
            </>
          ) : (
            <p>Giỏ hàng của bạn đang trống.</p>
          )}
        </div>
      </div>

      {showSuccess && <div className="success-toast">🎉 Đặt hàng thành công!</div>}
    </div>
  );
};

export default CheckoutPage;
