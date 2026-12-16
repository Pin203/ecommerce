// FeedbackPage.jsx
import React from 'react';
import FeedbackForm from './FeedbackForm';

const FeedbackPage = ({ productDetailId }) => {

  return (
    <div className="feedback-page">
      <h3>Đánh Giá Sản Phẩm</h3>

      <FeedbackForm
        productDetailId={productDetailId}
      />

    </div>
  );
};

export default FeedbackPage;
