import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { loadHomeProducts } from './homeProducts';
import pitch from './look75.png';
import pink from './look78.png';
import road from './look18.jpg';
import street from './look63.jpg';
import classic from './look45.jpg';
import './HomePage.css';

const campaigns = [
  [pitch, 'Bóng đá', 'Làm chủ', 'sân cỏ.', 'Puma'],
  [pink, 'Phong cách', 'Bật sắc', 'cá tính.', 'Adidas'],
  [road, 'Chạy bộ', 'Chinh phục', 'đường dài.', 'Adidas'],
];
const groups = [
  ['hang-moi', 'Hàng mới', 'sanphammoi'],
  ['uu-dai', 'Ưu đãi', 'sanphamsale'],
  ['noi-bat', 'Nổi bật', 'sanphamnoibat'],
];
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

function Campaign() {
  const [index, setIndex] = useState(0);
  const [photo, sport, title, accent, brand] = campaigns[index];
  return (
    <section className="campaign" aria-label="Bộ sưu tập theo phong cách">
      <img key={photo} src={photo} alt="" fetchPriority="high" />
      <div key={sport} className="campaign-copy" aria-live="polite">
        <span>H2VP &nbsp; / &nbsp; {sport}</span>
        <h1>{title}<br /><em>{accent}</em></h1>
        <div className="home-copy">
          <Link to="/products">Khám phá ngay <span aria-hidden="true">↗︎</span></Link>
          <Link to={'/products?name=' + brand}>Xem {brand}</Link>
        </div>
      </div>
      <div className="campaign-controls">
        <span>0{index + 1} &nbsp; / &nbsp; 03</span>
        <button aria-label="Ảnh trước" onClick={() => setIndex((index + campaigns.length - 1) % campaigns.length)}>←</button>
        <button aria-label="Ảnh tiếp theo" onClick={() => setIndex((index + 1) % campaigns.length)}>→</button>
      </div>
    </section>
  );
}

function Shelf({ group, items, standalone = false }) {
  const [id, title, key] = group;
  const rail = useRef(null);
  const move = direction => rail.current.scrollBy({
    left: direction * rail.current.clientWidth, behavior: 'auto',
  });
  return (
    <section className="shoe-shelf" id={id}>
      <div className="shelf-head">
        <h2>{title}</h2>
        {!standalone && items.length > 2 && <>
          <button onClick={() => move(-1)} aria-label={title + ' trước'}>←</button>
          <button onClick={() => move(1)} aria-label={title + ' tiếp theo'}>→</button>
        </>}
      </div>
      {!items.length && <p>Chưa có sản phẩm trong mục này.</p>}
      <div className="shoe-rail" ref={rail}>
        {items.map(p => {
          const price = Number(p.price);
          const current = key === 'sanphamsale'
            ? price * (1 - Number(p.discount || 0) / 100)
            : Number(p.gia) || price;
          return (
            <article key={p.id_product_detail || p.id_product}>
              <Link to={'/product/' + p.id_product}>
                <div className="shoe-picture">
                  <img src={p.img} alt="" loading="lazy" />
                  {price > current && <b>−{Math.round((1 - current / price) * 100)}%</b>}
                </div>
                <h3>{p.name}</h3>
              </Link>
              <div className="shoe-price">{money.format(current)}
                {current < price && <del>{money.format(price)}</del>}
              </div>
              <Link className="quick-buy" to={'/checkout/' + p.id_product}>Mua ngay <span aria-hidden="true">↗︎</span></Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function HomePage({ collection }) {
  const [data, setData] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let timer;
    function request(retried) {
      loadHomeProducts().then(products => {
        if (active) setData(products);
      }).catch(error => {
        if (!active) return;
        const delay = error.retryAt - Date.now();
        if (!retried && error.retryAt && delay <= 60000) {
          timer = setTimeout(() => request(true), delay + 100);
        } else {
          setData(false);
        }
      });
    }
    request(false);
    return () => { active = false; clearTimeout(timer); };
  }, [attempt]);
  const selected = groups.find(([id]) => id === collection);
  if (selected && data) {
    return <div className="store-home collection-page">
      <Shelf standalone group={selected} items={data[selected[2]] || []} />
    </div>;
  }

  return (
    <div className="store-home">
      {!selected && <Campaign />}
      {!selected && <nav className="collection-links" aria-label="Bộ sưu tập">
        {groups.map(([id, title]) => <a key={id} href={'#' + id}>{title}</a>)}
        <Link to="/products">Tất cả sản phẩm ↗︎</Link>
      </nav>}
      {data === null && <div className="shoe-loading" role="status">Đang tải sản phẩm…</div>}
      {data === false && <div className="shoe-error" role="alert">
        Không thể tải sản phẩm. <button onClick={() => { setData(null); setAttempt(attempt + 1); }}>Thử lại</button>
      </div>}
      {data && <Shelf group={groups[0]} items={data.sanphammoi || []} />}
      {!selected && <div className="look-grid">
        {[[classic, 'Tối giản', 'Nike'], [street, 'Đường phố', 'Jordan']].map(([img, label, query]) =>
          <Link key={label} to={'/products?name=' + query}>
            <img src={img} alt="" loading="lazy" />
            <span>{label} <small>Xem {query} ↗︎</small></span>
          </Link>
        )}
      </div>}
      {data && groups.slice(1).map(group => <Shelf key={group[0]} group={group} items={data[group[2]] || []} />)}
      <aside className="store-benefits">
        <span>Giao hàng toàn quốc</span><span>Thanh toán khi nhận hàng</span><span>Đổi sản phẩm lỗi</span>
      </aside>
    </div>
  );
}
