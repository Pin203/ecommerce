import { Link, Outlet, useLocation } from 'react-router-dom';
import Header from '../components/client/headers/header';
import Footer from '../components/client/footer/footer';

const titles = {
  news: 'Tin tức', 'my-orders': 'Đơn hàng', wishlist: 'Yêu thích',
  product: 'Chi tiết sản phẩm', usepf: 'Tài khoản', products: 'Cửa hàng',
  'lien-he': 'Liên hệ', gioithieu: 'Giới thiệu', checkout: 'Thanh toán',
  thanhtoan: 'Thanh toán', home: 'Bộ sưu tập',
};

export default function ClientLayout() {
  const { pathname } = useLocation();
  const title = titles[pathname.split('/')[1]];
  return (
    <>
      <Header />
      <main className="shop-main">
        {title && <nav className="shop-trail" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link> / {pathname.startsWith('/product/') && <><Link to="/products">Cửa hàng</Link> / </>}{title}
        </nav>}
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
