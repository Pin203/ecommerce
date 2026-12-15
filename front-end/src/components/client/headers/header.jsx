import React, { useEffect, useState, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
// Giả định các Context và thư viện này đã được cài đặt và sử dụng đúng cách
import { useCart } from '../../../pages/client/cart/CartContext';
import MiniCartPopup from '../../../pages/client/cart/MiniCart';
import debounce from 'lodash.debounce';

const Header = () => {
    // === QUẢN LÝ STATE ===
    // Trạng thái người dùng, được lấy từ localStorage
    const [user, setUser] = useState(null);
    // Trạng thái hiển thị của giỏ hàng mini
    const [isMiniCartOpen, setIsMiniCartOpen] = useState(false);
    // Trạng thái của thanh tìm kiếm và gợi ý
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState({ products: [] });
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [totalResults, setTotalResults] = useState(0);
    // Trạng thái dropdown thương hiệu
    const [brands, setBrands] = useState([]);
    const [isBrandsDropdownOpen, setIsBrandsDropdownOpen] = useState(false);
    // Trạng thái lỗi khi lấy dữ liệu thương hiệu
    const [brandError, setBrandError] = useState(null);

    // === REFS CHO CÁC THỜI GIAN CHỜ (TIMEOUTS) ===
    const navigate = useNavigate();
    const { cartQuantity, clearCart } = useCart();
    const [menu, setMenu] = useState(false);
    const [account, setAccount] = useState(false);
    const head = useRef(null);
    const location = useLocation();
    const searchInputRef = useRef(null);
    const miniCartTimeoutRef = useRef(null);

    // === SIDE EFFECTS VÀ LIFECYCLE ===
    useEffect(() => {
        // Lấy thông tin người dùng từ localStorage khi component được tải
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                console.error("Lỗi khi parse user từ localStorage:", e);
                setUser(null);
            }
        }

        // Lắng nghe sự kiện thay đổi của localStorage
        const handleStorageChange = () => { // Đã sửa lỗi cú pháp ở đây
            const updatedUser = localStorage.getItem('user');
            if (updatedUser) {
                try {
                    setUser(JSON.parse(updatedUser));
                } catch (e) {
                    console.error("Lỗi khi parse user từ localStorage:", e);
                    setUser(null);
                }
            } else {
                setUser(null);
            }
        };

        window.addEventListener('storage', handleStorageChange);

        // Lắng nghe click bên ngoài để đóng gợi ý tìm kiếm
        const handleClickOutside = (event) => {
            if (searchInputRef.current && !searchInputRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);

        // Hàm fetchBrands được định nghĩa trong useEffect để tránh re-render không cần thiết
        const fetchBrands = async () => {
            try {
                const response = await fetch(`${process.env.REACT_APP_LARAVEL_API_URL}/api/brands`);
                if (!response.ok) {
                    throw new Error('Lỗi mạng khi lấy thương hiệu');
                }
                const data = await response.json();
                setBrands(data);
            } catch (error) {
                console.error('Lỗi khi lấy thương hiệu:', error);
                setBrandError('Không thể tải thương hiệu. Vui lòng thử lại.');
            }
        };
        fetchBrands();

        // Cleanup function - quan trọng để tránh rò rỉ bộ nhớ
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            document.removeEventListener('mousedown', handleClickOutside);
            if (miniCartTimeoutRef.current) {
                clearTimeout(miniCartTimeoutRef.current);
            }

        };
    }, []);

    // === XỬ LÝ SỰ KIỆN ===
    // Xử lý đăng xuất người dùng
    const handleLogout = () => {
        console.log("Đang thực hiện đăng xuất...");
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        clearCart();
        navigate('/');
    };

    // Xử lý giỏ hàng mini khi di chuột vào
    const handleMouseEnterCart = () => {
        // Xóa timeout cũ nếu có để tránh đóng popup
        if (miniCartTimeoutRef.current) {
            clearTimeout(miniCartTimeoutRef.current);
        }
        setIsMiniCartOpen(true);
    };

    // Xử lý giỏ hàng mini khi di chuột ra
    const handleMouseLeaveCart = () => {
        // Đặt timeout để đóng popup sau 200ms, cho người dùng thời gian di chuột lại
        miniCartTimeoutRef.current = setTimeout(() => {
            setIsMiniCartOpen(false);
        }, 200);
    };

    const handleCloseMiniCart = () => {
        if (miniCartTimeoutRef.current) {
            clearTimeout(miniCartTimeoutRef.current);
        }
        setIsMiniCartOpen(false);
    };

    // Hàm debounce để tìm kiếm, tối ưu hiệu suất
    const fetchSearchSuggestions = useRef(
        debounce(async (query) => {
            if (query.length < 2) {
                setSearchResults({ products: [] });
                setTotalResults(0);
                setShowSuggestions(false);
                return;
            }
            try {
                const response = await fetch(`${process.env.REACT_APP_LARAVEL_API_URL}/api/search-suggestions?query=${encodeURIComponent(query)}`);
                if (!response.ok) {
                    throw new Error('Lỗi mạng');
                }
                const data = await response.json();
                setSearchResults(data);
                const total = data.products.length;
                setTotalResults(total);
                setShowSuggestions(true);
            } catch (error) {
                console.error('Lỗi khi lấy gợi ý tìm kiếm:', error);
                setSearchResults({ products: [] });
                setTotalResults(0);
                setShowSuggestions(false);
            }
        }, 300)
    ).current;

    const handleSearchInputChange = (event) => {
        const value = event.target.value;
        setSearchTerm(value);
        fetchSearchSuggestions(value);
    };

    // Xử lý tìm kiếm và điều hướng đến trang sản phẩm
    const handleSearchSubmit = () => {
        if (searchTerm.trim()) {
            // Chuyển hướng đến trang sản phẩm và đính kèm từ khóa tìm kiếm
            navigate(`/products?name=${encodeURIComponent(searchTerm.trim())}`);
            setSearchTerm('');
            setSearchResults({ products: [] });
            setTotalResults(0);
            setShowSuggestions(false);
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            handleSearchSubmit();
        }
    };

    // Xử lý click vào gợi ý tìm kiếm
    const handleSuggestionClick = (path) => {
        navigate(path);
        setSearchTerm('');
        setSearchResults({ products: [] });
        setTotalResults(0);
        setShowSuggestions(false);
    };


    useEffect(() => {
        setMenu(false);
        setAccount(false);
        setIsBrandsDropdownOpen(false);
        setIsMiniCartOpen(false);
        setShowSuggestions(false);
        window.scrollTo(0, 0);
    }, [location.pathname, location.search]);

    useEffect(() => {
        function close(event) {
            if (event.key === 'Escape' || !head.current?.contains(event.target)) {
                setMenu(false);
                setAccount(false);
                setIsBrandsDropdownOpen(false);
                setShowSuggestions(false);
            }
        }
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('pointerdown', close);
            document.removeEventListener('keydown', close);
        };
    }, []);

    return (
        <header className="shop-head" ref={head}>
            <div className="shop-bar">
                <button className="shop-toggle" aria-label="Menu" aria-expanded={menu}
                    onClick={() => { setMenu(!menu); setAccount(false); }}>
                    <Icon name={menu ? 'close' : 'menu'} />
                </button>
                <Link className="wordmark" to="/" aria-label="H2VP trang chủ">H2VP<span>.</span></Link>
                <nav aria-label="Điều hướng chính" className={menu ? 'shop-links open' : 'shop-links'}>
                    <NavLink to="/products">Sản phẩm</NavLink>
                    <div className="shop-drop">
                        <button onClick={() => { setIsBrandsDropdownOpen(!isBrandsDropdownOpen); setAccount(false); }}
                            aria-expanded={isBrandsDropdownOpen}>Thương hiệu ⌄</button>
                        {isBrandsDropdownOpen && <div className="shop-pop">
                            {brandError || brands.map(b => <Link key={b.id_brand} to={'/products/brand/' + b.id_brand}>{b.name}</Link>)}
                        </div>}
                    </div>
                    <NavLink to="/news">Tin tức</NavLink>
                    <NavLink to="/gioithieu">Giới thiệu</NavLink>
                    <NavLink to="/lien-he">Liên hệ</NavLink>
                </nav>
                    <div className="input-group search-bar position-relative" ref={searchInputRef}>
                        <input
                            type="search" aria-label="Tìm sản phẩm"
                            className="form-control"
                            placeholder="Tìm sản phẩm..."
                            value={searchTerm}
                            onChange={handleSearchInputChange}
                            onKeyPress={handleKeyPress}
                            onFocus={() => {
                                if (searchTerm.length > 1 && (searchResults.products.length > 0 || totalResults === 0)) {
                                    setShowSuggestions(true);
                                }
                            }}
                        />
                        <button className="btn btn-search" aria-label="Tìm kiếm" type="button" onClick={handleSearchSubmit}>
                            <Icon name="search" />
                        </button>

                        {showSuggestions && searchTerm.length > 1 && (
                            <div className="search-suggestions-popup">
                                {totalResults === 0 ? (
                                    <div className="no-results">Không tìm thấy kết quả nào.</div>
                                ) : (
                                    <>
                                        {searchResults.products.length > 0 && (
                                            <>
                                                {searchResults.products.map((product) => (
                                                    <div key={product.id} className="suggestion-item suggestion-product" onClick={() => handleSuggestionClick(`/product/${product.id}`)}>
                                                        {product.img && <img src={product.img} alt={product.name} className="suggestion-product-img" />}
                                                        <div className="suggestion-product-info">
                                                            <div className="suggestion-product-name">{product.name}</div>
                                                            <div className="suggestion-product-prices">
                                                                {product.discount > 0 && (
                                                                    <span className="original-price">
                                                                        {product.price.toLocaleString('vi-VN')}VND
                                                                    </span>
                                                                )}
                                                                <span className="final-price">
                                                                    {product.final_price.toLocaleString('vi-VN')}VND
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </>
                                        )}
                                        <Link to={`/products?name=${encodeURIComponent(searchTerm.trim())}`} className="view-more-results" onClick={() => setShowSuggestions(false)}>
                                            XEM THÊM KẾT QUẢ TÌM KIẾM ({totalResults})
                                        </Link>
                                    </>
                                )}
                            </div>
                        )}
                    </div>


                <div className="shop-actions">
                    <div className="shop-drop">
                        <button aria-label="Tài khoản" aria-expanded={account}
                            onClick={() => { setAccount(!account); setMenu(false); setIsBrandsDropdownOpen(false); }}>
                            <Icon name="person" />
                        </button>
                        {account && <div className="shop-pop">
                            {user ? <>
                                <Link to="/usepf">Thông tin cá nhân</Link>
                                <button onClick={handleLogout}>Đăng xuất</button>
                            </> : <>
                                <Link to="/dangnhap">Đăng nhập</Link>
                                <Link to="/dangky">Đăng ký</Link>
                            </>}
                            <Link to="/my-orders">Đơn hàng</Link>
                        </div>}
                    </div>
                    <Link to="/wishlist" aria-label="Yêu thích"><Icon name="heart" /></Link>
                    <div className="shop-drop" onMouseEnter={handleMouseEnterCart} onMouseLeave={handleMouseLeaveCart}>
                        <Link to="/giohang" aria-label={'Giỏ hàng, ' + cartQuantity + ' sản phẩm'}>
                            <Icon name="bag" /><b>{cartQuantity}</b>
                        </Link>
                        <MiniCartPopup isOpen={isMiniCartOpen} onClose={handleCloseMiniCart} />
                    </div>
                </div>
            </div>
        </header>
    );
};

const paths = {
    menu: 'M3 6H21M3 12H21M3 18H21',
    close: 'M5 5L19 19M19 5L5 19',
    bag: 'M4 7H20L21 21H3ZM8 9V6a4 4 0 0 1 8 0v3',
    search: 'M17 17L22 22M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
    person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
    heart: 'M12 21 3 12C-2 5 7-1 12 6 17-1 26 5 21 12Z',
};

function Icon({ name }) {
    return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={paths[name]} />
    </svg>;
}

export default Header;
