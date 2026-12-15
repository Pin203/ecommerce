import React from 'react';
import { Link } from 'react-router-dom';
import shoe from './revolution.jpg';
import './HomePage.css';
import Productnew from '../../../components/client/product/productnew';
import ProductFlash from '../../../components/client/product/productSale';
import Productnb from '../../../components/client/product/producnb';

const HomePage = () => {
    return (
        <div className="store-home">
            <section className="home-cover" aria-labelledby="home-title">
                <div className="home-copy">
                    <p>H2VP / Bộ sưu tập giày</p>
                    <h1 id="home-title">Bước đi<br />theo <em>chất riêng.</em></h1>
                    <Link to="/products">Khám phá ngay <span aria-hidden="true">→</span></Link>
                </div>
                <img src={shoe} alt="Giày Nike Revolution 8 trắng xám" fetchPriority="high" />
            </section>
            <nav className="home-links" aria-label="Bộ sưu tập">
                <a href="#hang-moi">Hàng mới</a>
                <a href="#uu-dai">Ưu đãi</a>
                <a href="#noi-bat">Nổi bật</a>
            </nav>
            <div id="hang-moi"><Productnew /></div>
            <div id="uu-dai"><ProductFlash /></div>
            <div id="noi-bat"><Productnb /></div>
        </div>
    );
};

export default HomePage;
