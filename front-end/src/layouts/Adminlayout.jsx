// ClientLayout.js
import Sidebar from "../components/Admin/ddcon/Sidebar";
import { Link, Outlet, useLocation } from "react-router-dom";



const AdminLayout = () => {
  const { pathname } = useLocation();
  const section = pathname.split('/')[2];
  const titles = { viewpro: 'Sản phẩm', addPro: 'Thêm sản phẩm', editpro: 'Sửa sản phẩm',
    category: 'Danh mục', account: 'Tài khoản', bills: 'Đơn hàng', feedback: 'Đánh giá',
    brand: 'Thương hiệu', cmt: 'Bình luận', news: 'Tin tức', vocher: 'Mã giảm giá', contact: 'Liên hệ' };
  return (
    <div className="shop-admin">
      <Sidebar />
      <main className="main-content">
        <div className="admin-bar">
          <strong>H2VP &nbsp; / &nbsp; {titles[section] || 'Quản trị'}</strong>
          <Link to="/">Xem cửa hàng ↗︎</Link>
        </div>
        <Outlet />
      </main>
    </div>
  );
};


export default AdminLayout;
