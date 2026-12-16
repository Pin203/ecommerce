import './index.css';
import React from 'react';
import './App.css';
import { Link, Routes, Route } from 'react-router-dom';

// Layouts
import ClientLayout from './layouts/ClientLayout';
import AdminLayout from './layouts/Adminlayout';

// Client Pages
import HomePage from './pages/client/Home/HomePage';
import ProductFilter from './components/client/product/ProductFilter';
import ProductDetail from './components/client/productdetail/productdetail';
import CartPage from './pages/client/cart/CartPage';
import CheckoutPage from './pages/client/bill/CheckoutPage';
import MyOrdersPage from './components/client/bill/bill.jsx';
import DangNhap from './components/client/user/DangNhap.jsx';
import DangKy from './components/client/user/Register.jsx';
// import BrandProductsPage from './components/client/brand/branpage.jsx';
import BillDetailPage from './components/client/bill/BillDetailPage .jsx';
import NewsList from './components/client/news/page.jsx'; 
import NewsDetail from './components/client/news/newsdetail.jsx';
import UserProfile from './components/client/user/UserProfile.jsx';
import WishlistPage from './components/client/Wishlist/page.jsx';
import ContactPage from "./components/client/Contact/ContactPage.jsx";
// ✅ THÊM 2 DÒNG NÀY
import ForgotPassword from './components/client/user/ForgotPassword.jsx';
import ResetPassword from './components/client/user/ResetPassword.jsx';
import H2VPPage from './components/client/gioithieu/page.jsx';

// Admin Pages
import AdminProductList from './components/Admin/products/viewpro';
import AddProductForm from './components/Admin/products/creatproduct';
import EditProductForm from './components/Admin/products/editproduct';
import CategoryManager from './components/Admin/category/category';
import CategoryAdd from './components/Admin/category/creatcategory';
import EditCategory from './components/Admin/category/editcategory';
import AccountList from './components/Admin/user/AccountList.jsx';
import Dashboard from './components/Admin/TT/Statistic.jsx';
import AdminBillManagementPage from './components/Admin/BillAdmin/xnbill.jsx';
import AdminBillDetailPage from './components/Admin/BillAdmin/AdminBillDetail.jsx';
import ReviewManager from './components/Admin/feedback/FeedbackManager.jsx';
import BrandManagement from './components/Admin/brandAdmin/page.jsx';
import CommentAdmin from './components/Admin/cmt/AdminCommentList';
import AdminNewsList from './components/Admin/news/page.jsx';
import AdminNewsEdit from './components/Admin/news/editnews.jsx';
import AdminNewsAdd from './components/Admin/news/addnews.jsx';
import AdminContacts from "./components/Admin/contact/AdminContacts";
import AdminVoucher from "./components/Admin/vocher/AdminVoucher";

import PrivateRouteAdmin from './components/client/user/PrivateRouteAdmin';

function App() {
  return (
    <Routes>
      {/* 👤 Giao diện người dùng */}
      <Route path="/" element={<ClientLayout />}>
        <Route index element={<HomePage />} />
        <Route path="home/products" element={<HomePage collection="hang-moi" />} />
        <Route path="home/products/flash" element={<HomePage collection="uu-dai" />} />
        <Route path="/products/brand/:brandId" element={<ProductFilter />} />
        <Route path="product/:id" element={<ProductDetail />} />
        <Route path="products" element={<ProductFilter />} />
        <Route path="thanhtoan" element={<CheckoutPage />} />
        <Route path="checkout/:productId" element={<CheckoutPage />} />
        <Route path="my-orders" element={<MyOrdersPage />} />
        <Route path="my-orders/:id_bill" element={<BillDetailPage />} />
        <Route path="news" element={<NewsList />} />
        <Route path="news/:id" element={<NewsDetail />} />
         <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/usepf" element={<UserProfile/>} />
        <Route path="/lien-he" element={<ContactPage />} />
        <Route path="/gioithieu" element={<H2VPPage  />} />
    
        {/* ✅ THÊM 2 ROUTE MỚI */}
        <Route path="quen-mat-khau" element={<ForgotPassword />} />
        <Route path="doi-mat-khau" element={<ResetPassword />} />
      </Route>

      {/* 🛒 Giỏ hàng */}
      <Route path="/giohang" element={<CartPage />} />

      {/* 🔐 Admin */}
      <Route
        path="/admin"
        element={
          <PrivateRouteAdmin>
            <AdminLayout />
          </PrivateRouteAdmin>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="viewpro" element={<AdminProductList />} />
        <Route path="addPro" element={<AddProductForm />} />
        <Route path="editpro/:id" element={<EditProductForm />} />
        <Route path="category" element={<CategoryManager />} />
        <Route path="creatcategory" element={<CategoryAdd />} />
        <Route path="editcategory/:id" element={<EditCategory />} />
        <Route path="account" element={<AccountList />} />
        <Route path="bills" element={<AdminBillManagementPage />} />
        <Route path="bills/:id_bill" element={<AdminBillDetailPage  />} />
        <Route path="feedback" element={<ReviewManager />} />
        <Route path="brand" element={<BrandManagement />} />
     <Route path="/admin/cmt" element={<CommentAdmin />} />
     <Route path="news" element={<AdminNewsList />} />
     <Route path="addnew" element={<AdminNewsAdd/>} />
      <Route path="news/edit/:id" element={<AdminNewsEdit />} />
           <Route path="vocher" element={<AdminVoucher />} />
        <Route path="/admin/contact" element={<AdminContacts />} />
      </Route>

      {/* 🔑 Đăng nhập / Đăng ký */}
      <Route path="/dangnhap" element={<DangNhap />} />
      <Route path="/dangky" element={<DangKy />} />
      <Route path="*" element={
        <main className="container text-center py-5">
          <p>404</p>
          <h1>Không tìm thấy trang</h1>
          <p>Đường dẫn có thể đã thay đổi hoặc không còn tồn tại.</p>
          <Link className="btn btn-dark" to="/">Về trang chủ</Link>
        </main>
      } />
    </Routes>
  );
}

export default App;
