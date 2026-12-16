import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axios from 'axios';
import HomePage from './pages/client/Home/HomePage';

import { createHomeProductsLoader, loadHomeProducts } from './pages/client/Home/homeProducts';

jest.mock('axios');
jest.mock('./pages/client/Home/homeProducts', () => ({
  ...jest.requireActual('./pages/client/Home/homeProducts'),
  loadHomeProducts: jest.fn(),
}));

beforeEach(() => {
  loadHomeProducts.mockImplementation(createHomeProductsLoader());
  const product = { id_product: 42, name: 'Giày chạy bộ', img: '/shoe.jpg', price: 500000, gia: 450000, discount: 10 };
  axios.get.mockResolvedValue({
    data: {
      status: 'success',
      sanphammoi: [product],
      sanphamsale: [product],
      sanphamnoibat: [product],
    },
  });
});

test('trang chủ dẫn đến danh mục và ba nhóm sản phẩm', async () => {
  render(<MemoryRouter><HomePage /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Khám phá ngay' })).toHaveAttribute('href', '/products');
  await screen.findAllByText('Giày chạy bộ');
  const nav = screen.getByRole('navigation', { name: 'Bộ sưu tập' });
  for (const label of ['Hàng mới', 'Ưu đãi', 'Nổi bật']) {
    const link = within(nav).getByRole('link', { name: label });
    const section = document.getElementById(link.hash.slice(1));
    expect(section).toBeInTheDocument();
    const productLink = await within(section).findByRole('link', { name: /Giày chạy bộ/ });
    expect(productLink).toHaveAttribute('href', '/product/42');
  }
});

test('nút khám phá mở danh mục sản phẩm', () => {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<h1>Danh mục</h1>} />
      </Routes>
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole('link', { name: 'Khám phá ngay' }));
  expect(screen.getByRole('heading', { name: 'Danh mục' })).toBeInTheDocument();
});

test('đổi ảnh bộ sưu tập mà không tải lại danh sách sản phẩm', async () => {
  render(<MemoryRouter><HomePage /></MemoryRouter>);
  await screen.findAllByText('Giày chạy bộ');
  fireEvent.click(screen.getByRole('button', { name: 'Ảnh tiếp theo' }));
  expect(screen.getByRole('link', { name: 'Xem Adidas' })).toHaveAttribute('href', '/products?name=Adidas');
  fireEvent.click(screen.getByRole('button', { name: 'Ảnh trước' }));
  expect(screen.getByRole('link', { name: 'Xem Puma' })).toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledTimes(1);
});

test('cho phép thử lại khi tải sản phẩm thất bại', async () => {
  axios.get.mockRejectedValueOnce(new Error('offline'));
  render(<MemoryRouter><HomePage /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
  expect(await screen.findAllByText('Giày chạy bộ')).toHaveLength(3);
});

test('quay lại trang chủ trong lúc tải và sau khi tải dùng chung một yêu cầu', async () => {
  let finish;
  axios.get.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const open = () => render(<MemoryRouter><HomePage /></MemoryRouter>);
  open().unmount();
  const second = open();
  finish({ data: { status: 'success', sanphammoi: [{ id_product: 1, name: 'Giày mới', price: 100 }] } });
  await screen.findByText('Giày mới');
  second.unmount();
  open();
  await screen.findByText('Giày mới');
  expect(axios.get).toHaveBeenCalledTimes(1);
});

test('tự tải lại sau thời gian chờ khi máy chủ trả về 429', async () => {
  axios.get.mockRejectedValueOnce({ response: { status: 429, headers: { 'retry-after': '1' } } });
  render(<MemoryRouter><HomePage /></MemoryRouter>);
  await screen.findAllByText('Giày chạy bộ', {}, { timeout: 3000 });
  expect(axios.get).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
});
