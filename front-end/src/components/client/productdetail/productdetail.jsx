import { watchCatalog, readWithCooldown, recordLimit, remainingWait } from '../../../services/catalogRequests';
import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../../pages/client/cart/CartContext';
import FeedbackPageprodctdetail from '../../../pages/client/feedback/FeedbackPageprodctdetail';
import CommentSection from '../cmt/CommentSection';
import Swal from 'sweetalert2';

const ProductDetail = () => {
    const { id } = useParams();
    return <ProductView key={id} id={id} />;
};

function DeferredSection({ children }) {
    const node = useRef(null);
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        if (!window.IntersectionObserver) {
            setVisible(true);
            return;
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect();
                setVisible(true);
            }
        }, { rootMargin: '120px' });
        observer.observe(node.current);
        return () => observer.disconnect();
    }, []);
    return <div ref={node}>{visible && children}</div>;
}

const ProductView = ({ id }) => {
    const navigate = useNavigate();
    const { cartItems, cartBusy, editCart } = useCart();
    const [attempt, setAttempt] = useState(0);
    const [wishBusy, setWishBusy] = useState(false);
    const [product, setProduct] = useState(null);
    const [availableDetails, setAvailableDetails] = useState([]);
    const [mainImage, setMainImage] = useState('');
    const [thumbnails, setThumbnails] = useState([]);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [error, setError] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [stockQuantity, setStockQuantity] = useState(0); 
    const [showToast, setShowToast] = useState(false);
    const [isWishlisted, setIsWishlisted] = useState(false);

    const LARAVEL_API_URL = process.env.REACT_APP_LARAVEL_API_URL;

    useEffect(() => {
        setError(null);
        return watchCatalog('product/' + id, undefined, data => {
            if (data?.status !== 'success' || !data.product) {
                setError('Không tìm thấy sản phẩm.');
                return;
            }
            const item = data.product;
            setProduct(item);
            setAvailableDetails(item.other_details || []);
            setStockQuantity(Number(item.other_details?.[0]?.sl) || 0);
            setMainImage(item.img);
            setThumbnails(Array.isArray(item.img_phu) ? item.img_phu.filter(img => img && img !== item.img) : []);
        }, err => setError(err.wait ? 'Máy chủ đang bận. Vui lòng chờ một lát.' : 'Không thể tải chi tiết sản phẩm.'), 160);
    }, [id, attempt]);

    useEffect(() => {
        const brand = product?.brand?.id_brand;
        if (!brand) return;
        return watchCatalog('product/brand/' + brand, undefined, data => {
            setRelatedProducts(data.filter(item => item.id_product !== product.id_product));
        }, () => setRelatedProducts([]), 350);
    }, [product]);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!product || !user?.token) return;
        const controller = new AbortController();
        setWishBusy(true);
        const timer = setTimeout(async () => {
            try {
                const res = await readWithCooldown(LARAVEL_API_URL + '/api/wishlist/status/' + id,
                    { headers: { Authorization: 'Bearer ' + user.token } }, controller.signal);
                if (!controller.signal.aborted) setIsWishlisted(res.data.isWishlisted);
            } catch {
                // The product remains usable even if wishlist status is unavailable.
            } finally {
                if (!controller.signal.aborted) setWishBusy(false);
            }
        }, 450);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [id, product, LARAVEL_API_URL]);

    const detailId = availableDetails[0]?.id_product_detail;
    const inCart = cartItems.reduce((sum, item) => String(item.id_productdetail) === String(detailId)
        ? sum + Number(item.quantity) : sum, 0);
    const exceedsStock = quantity + inCart > stockQuantity;

    // ✅ Thêm hàm xử lý "Mua ngay"
    const handleBuyNow = () => {
        if (!product) {
            Swal.fire('Lỗi!', 'Không tìm thấy thông tin sản phẩm.', 'error');
            return;
        }
        // ✅ Điều hướng đến trang thanh toán với ID sản phẩm
        navigate(`/checkout/${product.id_product}`, { state: { quantity } });
    };

    // Hàm xử lý thêm vào giỏ hàng (giữ nguyên code của bạn)
    const handleAddToCart = async () => {
        let user = null;
        try {
            const userStr = localStorage.getItem('user');
            user = JSON.parse(userStr);
        } catch (e) {
            user = null;
        }

        if (!user || !user.token || !user.id_user) {
            Swal.fire({
                icon: 'warning',
                title: 'Chưa đăng nhập',
                text: 'Bạn cần đăng nhập để thêm vào giỏ hàng.',
                showCancelButton: true,
                confirmButtonText: 'Đăng nhập',
                cancelButtonText: 'Hủy'
            }).then((result) => {
                if (result.isConfirmed) {
                    navigate('/dangnhap');
                }
            });
            return;
        }

        const firstDetail = availableDetails.length > 0 ? availableDetails[0] : null;

        if (!firstDetail || !firstDetail.id_product_detail) {
            console.error("Không tìm thấy chi tiết sản phẩm để thêm vào giỏ hàng.");
            Swal.fire('Lỗi!', 'Sản phẩm này hiện không thể thêm vào giỏ hàng.', 'error');
            return;
        }

        const cartItem = {
            id_user: user.id_user,
            id_productdetail: firstDetail.id_product_detail,
            quantity: quantity,
        };

        if (cartBusy || exceedsStock) return;
        try {
            const added = await editCart(() => axios.post(LARAVEL_API_URL + '/api/cart', cartItem, {
                headers: { Authorization: 'Bearer ' + user.token },
                timeout: 12000,
            }));
            if (!added) return;
            setShowToast(true);
            setTimeout(() => setShowToast(false), 2000);
            setQuantity(1);
        } catch (err) {
            Swal.fire('Không thể thêm vào giỏ', err.message, 'warning');
        }
    };

    // Hàm xử lý thêm/xóa khỏi wishlist (giữ nguyên code của bạn)
    const handleToggleWishlist = async () => {
        const user = JSON.parse(localStorage.getItem('user'));

        if (!user || !user.token) {
            Swal.fire({
                icon: 'warning',
                title: 'Chưa đăng nhập!',
                text: 'Bạn cần đăng nhập để thêm sản phẩm vào danh sách yêu thích.',
                showCancelButton: true,
                confirmButtonText: 'Đăng nhập ngay',
                cancelButtonText: 'Hủy'
            }).then((result) => {
                if (result.isConfirmed) {
                    navigate('/dangnhap');
                }
            });
            return;
        }

        if (wishBusy || remainingWait()) return;
        setWishBusy(true);
        try {
            if (isWishlisted) {
                await axios.delete(`${LARAVEL_API_URL}/api/wishlist/${id}`, {
                    headers: {
                        Authorization: `Bearer ${user.token}`,
                    },
                });
                Swal.fire('Thành công!', 'Đã xóa sản phẩm khỏi danh sách yêu thích.', 'success');
            } else {
                await axios.post(`${LARAVEL_API_URL}/api/wishlist`, { product_id: id }, {
                    headers: {
                        Authorization: `Bearer ${user.token}`,
                    },
                });
                Swal.fire('Thành công!', 'Đã thêm sản phẩm vào danh sách yêu thích.', 'success');
            }

            setIsWishlisted(!isWishlisted);

        } catch (err) {
            recordLimit(err);
            Swal.fire('Lỗi!', 'Có lỗi xảy ra, vui lòng thử lại.', 'error');
        } finally {
            setWishBusy(false);
        }
    };
    
    if (error) return <p role="alert">{error} <button onClick={() => setAttempt(n => n + 1)}>Thử lại</button></p>;
    if (!product) return <p>Đang tải chi tiết sản phẩm...</p>;

    const originalPrice = product.discount && product.discount > 0
        ? product.price / (1 - product.discount / 100)
        : product.price;

    return (
        <div className="product-detail-container">
            {showToast && (
                <div style={{
                    position: 'fixed',
                    top: '20%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: '#38a169',
                    color: 'white',
                    padding: '14px 24px',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    zIndex: 9999,
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    transition: 'opacity 0.3s ease-in-out'
                }}>
                    ✅ Đã thêm vào giỏ hàng!
                </div>
            )}

            <div className="product-main-content">
                <div className="product-images">
                    <div className="main-image">
                        <img src={mainImage || 'https://via.placeholder.com/400'} alt={product.name || 'Sản phẩm'} />
                    </div>
                    <div className="thumbnails">
                        {thumbnails.length > 0 ? (
                            thumbnails.map((thumbPath, index) => (
                                <img
                                    key={index}
                                    src={thumbPath}
                                    alt={`${product.name} - ảnh ${index + 1}`}
                                    onClick={() => setMainImage(thumbPath)}
                                    className={mainImage === thumbPath ? 'active' : ''}
                                />
                            ))
                        ) : (
                            <img
                                src={mainImage || 'https://via.placeholder.com/100'}
                                alt={`${product.name} - ảnh chính`}
                                className="active"
                                style={{ cursor: 'default' }}
                            />
                        )}
                    </div>
                </div>

                <div className="product-info-wrapper">
                    <div className="product-info">
                        <div className="product-header">
                            <h2>{product.name}</h2>
                            <span
                                className={`wishlist-icon ${isWishlisted ? 'active' : ''}`}
                                onClick={handleToggleWishlist}
                            >
                                <i className={isWishlisted ? 'fas fa-heart' : 'far fa-heart'}></i>
                            </span>
                        </div>
                        <p className="product-meta">
                            Mã: <span className="product-code">{product.id_product}</span> |
                            Thương hiệu: <span className="product-brand">{product.brand?.name || 'N/A'}</span> |
                            Số lượng: <span className="status-available">{stockQuantity}</span><br />
                            Màu: {product.color || 'N/A'}
                        </p>
                        <p className="price">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.final_price)}
                            {product.discount > 0 && (
                                <span className="old-price">
                                    Giá niêm yết: {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(originalPrice)}
                                </span>
                            )}
                        </p>

                        <div className="quantity-selector">
                            <button
                                className="quantity-btn minus"
                                onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                            >-</button>
                            <input
                                type="text"
                                value={quantity}
                                className="quantity-input"
                                readOnly
                            />
                            <button
                                className="quantity-btn plus"
                                onClick={() => {
                                    if (quantity < stockQuantity) {
                                        setQuantity(prev => prev + 1);
                                    } else {
                                        Swal.fire({
                                            icon: 'warning',
                                            title: 'Số lượng tối đa',
                                            text: `Chỉ còn ${stockQuantity} sản phẩm trong kho.`,
                                            timer: 2000,
                                            showConfirmButton: false
                                        });
                                    }
                                }}
                                disabled={quantity >= stockQuantity}
                            >+</button>
                        </div>
                        
                        {exceedsStock && (
                            <p className="max-quantity-message" style={{ color: 'red', marginTop: '10px' }}>
                                Đã có {inCart} trong giỏ. Có thể thêm tối đa {Math.max(0, stockQuantity - inCart)} sản phẩm.
                            </p>
                        )}

                        <div className="add-to-cart-section">
                            <button className="add-to-cart-btn buy-now" disabled={quantity > stockQuantity} onClick={handleBuyNow}>Mua ngay</button>
                            <button className="add-to-cart-btn add-to-cart" disabled={cartBusy || exceedsStock} onClick={handleAddToCart}>Thêm Giỏ Hàng</button>
                        </div>

                        <div className="product-features benefit-section">
                            <h3><span className="icon-gift">🎁</span> Ưu Đãi</h3>
                            <ul>
                                <li><span className="icon-check">✔</span> Cam kết chính hãng</li>
                                <li><span className="icon-check">✔</span> Tặng bao đơn</li>
                                <li><span className="icon-check">✔</span> Kiểm hàng rồi mới thanh toán</li>
                                <li><span className="icon-check">✔</span> Bảo hành chính hãng</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            <div className="related-products-sidebar">
                <h3>Sản Phẩm Liên Quan</h3>
                {relatedProducts.length > 0 ? (
                    relatedProducts.map(p => (
                        <Link to={`/product/${p.id_product}`} key={p.id_product} className="related-item">
                            <img src={p.img || 'https://placehold.co/100x100'} alt={p.name} />
                            <div className="related-c">
                                <p>{p.name}</p>
                                <p className="related-item-price">
                                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p.final_price)}
                                </p>
                            </div>
                        </Link>
                    ))
                ) : (
                    <p>Không có sản phẩm liên quan.</p>
                )}
            </div>
            
             <div className="product-feedback-section" style={{ marginTop: '40px' }}>
                {availableDetails.length > 0 ? (
                    <DeferredSection><FeedbackPageprodctdetail productDetailId={detailId} /></DeferredSection>
                ) : (
                    <p>Chưa có đánh giá.</p>
                )}
            </div>

            <div className="product-description-section">
                <h3>Mô Tả Sản Phẩm</h3>
                <div dangerouslySetInnerHTML={{ __html: product.mota || 'Chưa có mô tả chi tiết.' }} />
            </div>

            <div className="product-care-section">
                <h3>Hướng dẫn bảo quản Giày</h3>
                <ul>
                    <li>- Không giặt bằng máy giặt</li>
                    <li>- Tránh ánh nắng trực tiếp</li>
                    <li>- Lau khô sau khi sử dụng</li>
                </ul>
            </div>

            <DeferredSection><CommentSection productId={product.id_product} /></DeferredSection>
        </div>
    );
};

export default ProductDetail;