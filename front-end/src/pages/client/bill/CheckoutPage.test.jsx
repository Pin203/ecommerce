import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../cart/CartContext';
import CheckoutPage from './CheckoutPage';

jest.mock('axios');
jest.mock('sweetalert2', () => ({ fire: jest.fn() }));
jest.mock('../cart/CartContext', () => ({ useCart: jest.fn() }));

beforeEach(() => {
  useCart.mockReturnValue({});
  localStorage.setItem('user', JSON.stringify({ id_user: 1 }));
  axios.get.mockImplementation(async url => ({
    data: url.includes('/user-info/')
      ? { name: 'An', dienthoai: '0900000000', diachi: 'Hà Nội' }
      : { product: { name: 'Giày', final_price: 100000, other_details: [{ id_product_detail: 7, sl: 5 }] } }
  }));
  axios.post.mockResolvedValue({ data: { success: true, discount: 10000 } });
});

afterEach(() => localStorage.clear());

function renderCheckout(quantity) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/checkout/42', state: { quantity } }]}>
      <Routes>
        <Route path="/checkout/:productId" element={<CheckoutPage />} />
        <Route path="/product/:id" element={<div>Chọn lại số lượng</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function openCheckout(quantity) {
  renderCheckout(quantity);
  await screen.findByText('Giày');
  return screen.getByPlaceholderText('Mã giảm giá');
}

test('Mua ngay dùng cùng số lượng khi áp mã và đặt hàng', async () => {
  const input = await openCheckout(3);
  expect(screen.getByText('Số lượng: 3')).toBeInTheDocument();
  fireEvent.change(input, { target: { value: 'SALE' } });
  fireEvent.click(screen.getByText('Áp dụng'));
  await screen.findByText(/Đã áp dụng voucher/);
  expect(axios.post.mock.calls[0][1]).toEqual({ code: 'SALE', total: 300000 });
  axios.post.mockResolvedValueOnce({ status: 201, data: {} });
  fireEvent.click(screen.getByText('ĐẶT HÀNG'));
  await screen.findByText(/Đặt hàng thành công/);
  expect(axios.post.mock.calls[1][1]).toMatchObject({
    products: [{ product_id: 7, quantity: 3, price: 100000 }],
    total_price: 320000, voucher: 'SALE'
  });
});

test.each(['', 'NEW'])('Xóa giảm giá cũ khi sửa mã thành "%s"', async value => {
  const input = await openCheckout();
  expect(screen.getByText('Số lượng: 1')).toBeInTheDocument();
  fireEvent.change(input, { target: { value: 'SALE' } });
  fireEvent.click(screen.getByText('Áp dụng'));
  await screen.findByText(/Đã áp dụng voucher/);
  fireEvent.change(input, { target: { value } });
  expect(screen.queryByText(/Đã áp dụng voucher/)).toBeNull();
  expect(screen.getByText('130.000₫')).toBeInTheDocument();
});

test('Không gửi đơn khi chưa áp dụng mã mới', async () => {
  const input = await openCheckout(2);
  fireEvent.change(input, { target: { value: 'NEW' } });
  fireEvent.click(screen.getByText('ĐẶT HÀNG'));
  expect(screen.getByText(/Hãy áp dụng/)).toBeInTheDocument();
  expect(axios.post).not.toHaveBeenCalled();
});

test('Quay lại sản phẩm nếu tồn kho không đủ', async () => {
  renderCheckout(6);
  expect(await screen.findByText('Chọn lại số lượng')).toBeInTheDocument();
  expect(axios.post).not.toHaveBeenCalled();
});

test('Thanh toán giỏ hàng giữ số lượng và cộng phí vận chuyển một lần', async () => {
  const clearCart = jest.fn();
  useCart.mockReturnValue({
    cartItems: [{ id_productdetail: 9, name: 'Áo', price: 80000, quantity: 2 }],
    cartTotal: 160000, fetchCart: jest.fn(), clearCart
  });
  render(<MemoryRouter initialEntries={['/thanhtoan']}><CheckoutPage /></MemoryRouter>);
  await screen.findByDisplayValue('An');
  axios.post.mockResolvedValueOnce({ status: 201, data: {} });
  fireEvent.click(screen.getByText('ĐẶT HÀNG'));
  await screen.findByText(/Đặt hàng thành công/);
  expect(axios.post.mock.calls[0][1]).toMatchObject({
    products: [{ product_id: 9, quantity: 2, price: 80000 }],
    total_price: 190000, voucher: null
  });
  expect(clearCart).toHaveBeenCalledTimes(1);
});
