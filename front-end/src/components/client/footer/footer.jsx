import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="shop-footer">
      <div>
        <Link className="wordmark" to="/">H2VP<span>.</span></Link>
        <p>Giày thể thao & phong cách đường phố</p>
      </div>
      <div><strong>Mua sắm</strong>
        <Link to="/products">Tất cả sản phẩm</Link>
        <Link to="/wishlist">Yêu thích</Link>
        <Link to="/my-orders">Đơn hàng</Link>
      </div>
      <div><strong>H2VP</strong>
        <Link to="/gioithieu">Giới thiệu</Link>
        <Link to="/news">Tin tức</Link>
        <Link to="/lien-he">Liên hệ</Link>
      </div>
      <div><strong>Hỗ trợ</strong>
        <a href="tel:0938523115">0938 523 115</a>
        <a href="mailto:H2VPshoestore@gmail.com">H2VPshoestore@gmail.com</a>
      </div>
    </footer>
  );
}
