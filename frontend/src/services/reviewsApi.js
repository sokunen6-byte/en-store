import api from "./api";

export async function getProductReviews(productId) {
  const res = await api.get(`/products/${productId}/reviews/`);
  return res.data;
}

export async function createProductReview(productId, payload) {
  const res = await api.post(`/products/${productId}/reviews/`, payload);
  return res.data;
}

export async function updateProductReview(productId, reviewId, payload) {
  const res = await api.patch(
    `/products/${productId}/reviews/${reviewId}/`,
    payload
  );
  return res.data;
}

export async function deleteProductReview(productId, reviewId) {
  await api.delete(`/products/${productId}/reviews/${reviewId}/`);
}
