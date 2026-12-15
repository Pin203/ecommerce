import { Link } from 'react-router-dom';
import street from '../../../pages/client/Home/look18.jpg';
import sneakers from '../../../pages/client/Home/look63.jpg';

export default function H2VPPage() {
  return (
    <div className="brand-story">
      <section>
        <div>
          <h1>Về H2VP.</h1>
          <p>Từ đường chạy đến những con phố quen, mỗi đôi giày đều có một nhịp đi riêng. H2VP mang đến các mẫu giày thể thao cho buổi tập và cả những ngày dạo phố.</p>
          <Link to="/products">Khám phá bộ sưu tập ↗︎</Link>
        </div>
        <img src={street} alt="Giày chạy bộ trên đường phố" />
      </section>
      <section>
        <img src={sneakers} alt="Giày thể thao đen trắng" />
        <div>
          <h2>Ghé cửa hàng</h2>
          <p>Thử giày trực tiếp tại 50 Đông Hưng Thuận 31, Quận 12, TP.HCM.</p>
          <Link to="/lien-he">Liên hệ cửa hàng ↗︎</Link>
        </div>
      </section>
    </div>
  );
}
