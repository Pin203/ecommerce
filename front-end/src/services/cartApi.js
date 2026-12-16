import axios from 'axios';

import { apiUrl as API_URL } from './urls';

export const getCartByUserId = async (userId) => {
  const response = await axios.get(`${API_URL}/cart/${userId}`);
  return response.data;
};

export const addToCart = async ({ id_user, id_product_detail, quantity }) => {
  const response = await axios.post(`${API_URL}/cart`, {
    id_user,
    id_product_detail,
    quantity,
  });
  return response.data;
};
