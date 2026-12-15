import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome, faClipboardList, faBox, faTags, faUsers, faNewspaper,
  faGift, faShoppingCart, faChevronDown, faChevronUp,
  faStar, faSignOutAlt, faCommentDots, faBars, faEnvelope
} from '@fortawesome/free-solid-svg-icons';
import './Sidebar.css'; // Giả sử CSS không thay đổi

const Sidebar = () => {
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Cho toggle trên mobile

  const location = useLocation();
  React.useEffect(() => { setIsSidebarOpen(false); }, [location.pathname]);

  const toggleProducts = () => setIsProductsOpen(!isProductsOpen);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <>
      {/* Nút mở sidebar trên mobile */}
      {!isSidebarOpen && (
        <button className="btn btn-dark d-md-none mobile-toggle" onClick={toggleSidebar}>
          <FontAwesomeIcon icon={faBars} />
        </button>
      )}
      {/* Sidebar */}
      <div className={`sidebar-custom bg-dark text-white ${isSidebarOpen ? 'open' : ''}`}>
        <div className="d-flex justify-content-between align-items-center p-3 border-bottom border-secondary">
          <h5 className="mb-0">
            <FontAwesomeIcon icon={faHome} className="me-2" />
            H2VP Admin
          </h5>
          <button className="btn btn-sm btn-secondary d-md-none" onClick={toggleSidebar}>X</button>
        </div>
        <ul className="nav flex-column p-2">
          <li className="nav-item">
            <NavLink className="nav-link text-white" end to="/admin">
              <FontAwesomeIcon icon={faClipboardList} className="me-2" /> Tổng quan
            </NavLink>
          </li>
          {/* Sản phẩm */}
          <li className="nav-item">
            <button className="nav-link text-white d-flex justify-content-between align-items-center"
              onClick={toggleProducts}>
              <span><FontAwesomeIcon icon={faBox} className="me-2" /> Sản phẩm</span>
              <FontAwesomeIcon icon={isProductsOpen ? faChevronUp : faChevronDown} />
            </button>
            {isProductsOpen && (
              <ul className="nav flex-column ms-3">
                <li><NavLink className="nav-link text-white" to="/admin/category">Danh mục sản phẩm</NavLink></li>
                <li><NavLink className="nav-link text-white" to="/admin/viewpro">Danh sách sản phẩm</NavLink></li>
              </ul>
            )}
          </li>
          {/* Thương hiệu */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/brand">
              <FontAwesomeIcon icon={faTags} className="me-2" /> Thương hiệu
            </NavLink>
          </li>
          {/* Tài khoản */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/account">
              <FontAwesomeIcon icon={faUsers} className="me-2" /> Tài khoản
            </NavLink>
          </li>
         
          {/* Đơn hàng */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/bills">
              <FontAwesomeIcon icon={faShoppingCart} className="me-2" /> Đơn hàng
            </NavLink>
          </li>
          {/* Đánh giá */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/feedback">
              <FontAwesomeIcon icon={faStar} className="me-2" /> Đánh giá
            </NavLink>
          </li>
          {/* Bình luận */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/cmt">
              <FontAwesomeIcon icon={faCommentDots} className="me-2" /> Bình luận
            </NavLink>
          </li>
           {/* Voucher */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/vocher">
              <FontAwesomeIcon icon={faGift} className="me-2" /> Voucher
            </NavLink>
          </li>
          {/* Quản lý bài viết */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/admin/news">
              <FontAwesomeIcon icon={faNewspaper} className="me-2" /> Quản lý bài viết
            </NavLink>
          </li>
          <li className="nav-item">
  <NavLink className="nav-link text-white" to="/admin/contact">
    <FontAwesomeIcon icon={faEnvelope} className="me-2" /> Quản lý liên hệ
  </NavLink>
</li>
          {/* Đăng xuất */}
          <li className="nav-item">
            <NavLink className="nav-link text-white" to="/">
              <FontAwesomeIcon icon={faSignOutAlt} className="me-2" /> Quay Về Trang Chủ
            </NavLink>
          </li>
        </ul>
      </div>
    </>
  );
};

export default Sidebar;
