import React, { useEffect, useState } from 'react';
import { Carousel } from 'react-bootstrap';
import { db } from '../firebase';
import { ref, get } from 'firebase/database';
import WiresFrontPage from './Frontpage/WiresFrontPage';
import PipesFrontPage from './Frontpage/PipesFrontPage';
import FittingsFrontPage from './Frontpage/FittingsFrontPage';
import HitachiFrontPage from './Frontpage/HitachiDrillFrontPage';
import BoschDrillFrontPage from './Frontpage/BoschDrillFrontPage';
import BeltsFrontPage from './Frontpage/BeltsFrontPage';
import ChainsFrontPage from './Frontpage/ChainsFrontPage';


const Home = ({ fitcomponent }) => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = () => {
    const dataRef = ref(db, '/products');
    get(dataRef)
      .then((snapshot) => {
        if (snapshot.exists()) {
          const dataObject = snapshot.val();
          const dataKeys = Object.keys(dataObject);
          const dataEntries = dataKeys.map((key) => ({
            key,
            ...dataObject[key],
          }));
          dataEntries.sort((a, b) => a.rank - b.rank);
          setProducts(dataEntries);
        }
      })
      .catch((error) => {
        console.error('Error fetching products:', error);
      });
  };

  const GoToWires = () => {
    fitcomponent("Products", "Wires");
  };

  const getProductImage = (product) => {
    // Prioritize imageURL field (capital URL) first, then try other variants
    const imageUrl = product.imageURL || 
                     product.image || 
                     product.imageUrl || 
                     product.img || 
                     product.picture || 
                     product.imageLink ||
                     product.photos ||
                     product.thumbnail ||
                     null;
    
    // Log detailed information for debugging
    console.log('Product Details:', {
      name: product.name,
      imageURL: imageUrl,
    });
    
    // Validate URL is not empty string
    if (!imageUrl || imageUrl.trim() === '') {
      console.warn(`No valid image URL found for product: ${product.name}`);
      return 'https://via.placeholder.com/250x200?text=No+Image+Available';
    }
    
    return imageUrl;
  };

  return (
    <div>
      <section id="home">
        <div class="container" style={{ color: 'white' }}>
          <h2> <span>Welcome to EGS</span> <br /> Your Electrical Gadgets Store</h2>
          <p>Get your product delivered to your doorstep.</p>
          <button onClick={GoToWires}>Explore Now</button>
        </div>
      </section>


      {/* <section id="Featured" className="my-5 pb-2">

        <div className="container text-center pt-5">
          <h3>Featured DayTime crackers</h3>
          <hr className="mx-auto" />
          <h4 className='pb-2'>Best Selling Confetti Crackers</h4>
          <WiresFrontPage />

          <h4>Best Selling Colorful Smoke Bombs</h4>
          <hr className="mx-auto" />
          <PipesFrontPage />

          <h4>Best Selling Parachute Rockets</h4>
          <hr className="mx-auto" />
          <FittingsFrontPage />
        </div>

        <div className="container text-center py-2">
          <h3>Featured Combination Boxes</h3>
          <hr className="mx-auto" />
          <p>Best Selling Family Packs</p>
          <HitachiFrontPage />
        </div>

        <div className="container text-center py-3">
          <h3>Featured Fancy Showpieces </h3>
          <hr className="mx-auto" />
          <p>Best Selling Sky Show Packs</p>
          <BoschDrillFrontPage />
        </div>

        <div className="container text-center py-3">
          <h3>Featured Kids’s Special Crackers </h3>
          <hr className="mx-auto" />
          <p>Best Selling Pop-pops</p>
          <BeltsFrontPage />
        </div>

        <div className="container text-center py-3">
          <h3>Featured Sound Crackers</h3>
          <hr className="mx-auto" />
          <p>Best Selling Double/Triple Sound Bomb</p>
          <ChainsFrontPage />
        </div>

      </section> */}

      {/* Horizontal Scrolling Products Section */}
      <section id="products-scroll" className="my-5 py-5 bg-light">
        <div className="container">
          <h3 className="text-center mb-4">Featured Products</h3>
          <div 
            className="d-flex gap-3 pb-3"
            style={{ overflowX: 'auto', scrollBehavior: 'smooth', paddingBottom: '10px' }}
          >
            {products.slice(0, Math.ceil(products.length / 2)).map((product) => (
              <div 
                key={product.key} 
                className="flex-shrink-0"
                style={{ minWidth: '250px' }}
              >
                <div className="card h-100 shadow-sm">
                  <div style={{ height: '200px', overflow: 'hidden', backgroundColor: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img 
                      src={getProductImage(product)}
                      alt={product.name}
                      className="w-100 h-100"
                      style={{ objectFit: 'contain', padding: '8px', maxHeight: '100%' }}
                      onError={(e) => {
                        console.error('Image failed to load for product:', product.name, 'URL:', e.target.src);
                        e.target.src = 'https://via.placeholder.com/250x200?text=No+Image+Available';
                      }}
                      onLoad={() => {
                        console.log('Image loaded successfully for:', product.name);
                      }}
                    />
                  </div>
                  <div className="card-body">
                    <h6 className="card-title text-truncate">{product.name}</h6>
                    <p className="card-text text-muted small mb-2">
                      {product.type}
                    </p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-bold text-primary">₹{product.price}</span>
                      <span className="badge bg-warning text-dark">★ {product.rank || 0}</span>
                    </div>
                    <button 
                      className="btn btn-sm btn-outline-primary mt-3 w-100"
                      onClick={() => fitcomponent("Products", product.type)}
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="products-scroll-2" className="my-5 py-5">
        <div className="container">
          <h3 className="text-center mb-4">Featured Products</h3>
          <div 
            className="d-flex gap-3 pb-3"
            style={{ overflowX: 'auto', scrollBehavior: 'smooth', paddingBottom: '10px' }}
          >
            {products.slice(Math.ceil(products.length / 2)).map((product) => (
              <div 
                key={product.key} 
                className="flex-shrink-0"
                style={{ minWidth: '250px' }}
              >
                <div className="card h-100 shadow-sm">
                  <div style={{ height: '200px', overflow: 'hidden', backgroundColor: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img 
                      src={getProductImage(product)}
                      alt={product.name}
                      className="w-100 h-100"
                      style={{ objectFit: 'contain', padding: '8px', maxHeight: '100%' }}
                      onError={(e) => {
                        console.error('Image failed to load for product:', product.name, 'URL:', e.target.src);
                        e.target.src = 'https://via.placeholder.com/250x200?text=No+Image+Available';
                      }}
                      onLoad={() => {
                        console.log('Image loaded successfully for:', product.name);
                      }}
                    />
                  </div>
                  <div className="card-body">
                    <h6 className="card-title text-truncate">{product.name}</h6>
                    <p className="card-text text-muted small mb-2">
                      {product.type}
                    </p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-bold text-primary">₹{product.price}</span>
                      <span className="badge bg-warning text-dark">★ {product.rank || 0}</span>
                    </div>
                    <button 
                      className="btn btn-sm btn-outline-primary mt-3 w-100"
                      onClick={() => fitcomponent("Products", product.type)}
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="my-5 py-5" >
        <div className="container">
          <div className="row">
            <div className="col-lg-6">
              <Carousel>
                <Carousel.Item>
                  <img
                    className="d-block w-100 rounded same-height "
                    src="https://res.cloudinary.com/dr9vtaihj/image/upload/EGC_Slide_mk82ov.jpg"
                    alt="First slide"
                  />
                </Carousel.Item>
                <Carousel.Item>
                  <img
                    className="d-block w-100 rounded same-height"
                    src="https://res.cloudinary.com/dr9vtaihj/image/upload/ECG-BG_lfoxgu.jpg"
                    alt="Second slide"
                  />
                </Carousel.Item>
              <Carousel.Item>
                  <img
                    className="d-block w-100 rounded same-height"
                    src="https://res.cloudinary.com/dr9vtaihj/image/upload/EGC_background_rjubti.jpg"
                    alt="Second slide"
                  />
                </Carousel.Item>
                <Carousel.Item>
                  <img
                    className="d-block w-100 rounded same-height"
                    src="https://res.cloudinary.com/dr9vtaihj/image/upload/ECG_SlideBar_wmappr.jpg"
                    alt="Second slide"
                  />
                </Carousel.Item>
              </Carousel>
            </div>
            <div className="col-lg-6 d-flex align-items-center">
              <div>
                <h2 className="mb-4">About Us</h2>
                <p className="text-muted">
                  EGS is your one-stop destination for all electrical gadgets needs. With a wide range of products and top-notch customer service, we strive to make your shopping experience seamless and convenient.
                </p>
                <p className="text-muted">
                  Our mission is to provide high-quality products at competitive prices, delivered right to your doorstep. Whether you're a professional contractor or a DIY enthusiast, we have everything you need to get the job done.
                </p>
                <p className="text-muted">
                  Shop with confidence at EGC and join our growing community of satisfied customers.
                </p>
                 <h3 className="mt-4">Why Choose Us?</h3>
                <ul className="text-muted">
                  <li>Wide selection of products</li>
                  <li>Competitive prices</li>
                  <li>Top-notch customer service</li>
                  <li>Convenient online shopping experience</li>
                  <li>Fast and reliable delivery</li>
                  <li>Customer satisfaction guarantee</li>
                </ul> 
              </div>
            </div>
          </div>
        </div>
      </section>

      <div>
        {/* <section id="Category" className="my-5 pb-5">
        <div className="container text-center mt-5">
          <h3>Shop By Categories</h3>
          <hr className="mx-auto" />

          <div className="row mt-5">
            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/wires1.png" alt="" onClick={GoToWires} />
                <div className="bottom mt-2">
                  <h2>Wires & Cables</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/pipes2.png" alt="" onClick={GoToPipes} />
                <div className="bottom mt-2">
                  <h2>Pipes</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/pvc-fittings.jpg" alt="" onClick={GoToFittings} />
                <div className="bottom mt-2">
                  <h2>PVC Fittings</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/bulbs.jpg" alt="" onClick={GoToBulbs} />
                <div className="bottom mt-2">
                  <h2>Lightings</h2>
                </div>
              </div>
            </div>
          </div>

          <div className="row mt-5">
            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/drill.jpg" alt="" onClick={GoToDrillMachine} />
                <div className="bottom mt-2">
                  <h2>Drill Machine</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height w-150" src="Images/bosch2.webp" alt="" onClick={GoToBoschDrillMachine} />
                <div className="bottom mt-2">
                  <h2>Drill Machine</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height w-80" src="Images/heatgun.jpg" alt="" onClick={GoToHeat} />
                <div className="bottom mt-2">
                  <h2>Heat Gun And Air Bowlers</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/belts.webp" alt="" onClick={GoToBelts} />
                <div className="bottom mt-2">
                  <h2>Belts</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/chains.jpg" alt="" onClick={GoToChains} />
                <div className="bottom mt-2">
                  <h2>Chains</h2>
                </div>
              </div>
            </div>

            <div className="one col-lg-3 col-md-6 col-12">
              <div className="image-container position-relative">
                <img className="img-fluid same-height" src="Images/bearing.webp" alt="" onClick={GoToBearing} />
                <div className="bottom mt-2">
                  <h2>Bearings</h2>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section> */}
      </div>

    </div>
  )
}

export default Home