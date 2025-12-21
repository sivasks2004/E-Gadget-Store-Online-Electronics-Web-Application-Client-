import React, { useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { get, push, ref, remove, set } from 'firebase/database';
import Swal from 'sweetalert2';
import { onAuthStateChanged } from 'firebase/auth';

const ProductInfo = ({ productType, products }) => {
    const [tableData, setTableData] = useState([]);
    const [stockAvailability, setStockAvailability] = useState({});
    const [loggedinuid, setLoggedinuid] = useState(null);
    const [bigmodal, setBigmodal] = useState(false);
    const [modalProduct, setModalProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [buyNowModal, setBuyNowModal] = useState(false);
    const [buyNowProduct, setBuyNowProduct] = useState(null);
    const [buyNowQuantity, setBuyNowQuantity] = useState(1);

    useEffect(() => {
        // If parent provides products, use them; otherwise fetch from DB
        const applyFromProps = (list) => {
            const dataEntries = list
                .filter((entry) => !productType || entry.type === productType)
                .sort((a, b) => (a.rank || 0) - (b.rank || 0));
            setTableData(dataEntries);
            const stockData = {};
            dataEntries.forEach((entry) => {
                stockData[entry.key] = entry.stock;
            });
            setStockAvailability(stockData);
        };

        if (Array.isArray(products)) {
            applyFromProps(products);
            return;
        }

        const fetchData = async () => {
            try {
                const dataRef = ref(db, '/products');
                const snapshot = await get(dataRef);
                if (snapshot.exists()) {
                    const dataObject = snapshot.val();
                    const dataKeys = Object.keys(dataObject);
                    const dataEntries = dataKeys
                        .map((key) => ({
                            key,
                            ...dataObject[key],
                        }))
                        .filter((entry) => !productType || entry.type === productType)
                        .sort((a, b) => (a.rank || 0) - (b.rank || 0));

                    setTableData(dataEntries);

                    const stockData = {};
                    dataEntries.forEach((entry) => {
                        stockData[entry.key] = entry.stock;
                    });
                    setStockAvailability(stockData);
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            }
        };

        fetchData();
    }, [productType, products]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                const uid = user.uid;
                setLoggedinuid(uid);

                const userRef = ref(db, 'users/' + uid);

                get(userRef)
                    .then((snapshot) => {
                        if (snapshot.exists()) {
                            setLoggedinuid(uid);
                        }
                    })
                    .catch((error) => {
                        console.error('Error fetching Realtime Database data:', error);
                    });
            }
        });

        return () => {
            unsubscribe();
        };
    }, []);

    const addtocart = (productID, quantity) => {
        if (loggedinuid) {
            const userCartRef = ref(db, 'users/' + loggedinuid + '/cart');
            get(userCartRef)
                .then((snapshot) => {
                    if (snapshot.exists()) {
                        const cartItems = Object.values(snapshot.val());
                        const isProductInCart = cartItems.some(item => item.productID === productID);
                        if (isProductInCart) {
                            Swal.fire({
                                icon: 'warning',
                                title: 'Product already in cart',
                                showConfirmButton: true,
                                timer: 3000
                            });
                        } else if (stockAvailability[productID] >= quantity) {
                            push(ref(db, 'users/' + loggedinuid + '/cart'), {
                                productID,
                                quantity,
                            });
                            Swal.fire({
                                icon: 'success',
                                title: 'Successfully Added to the cart',
                                showConfirmButton: true,
                                timer: 3000
                            });
                        } else {
                            Swal.fire({
                                icon: 'warning',
                                title: 'Not enough stock',
                                showConfirmButton: true,
                                timer: 3000
                            });
                        }
                    } else {
                        if (stockAvailability[productID] >= quantity) {
                            push(ref(db, 'users/' + loggedinuid + '/cart'), {
                                productID,
                                quantity,
                            });
                            Swal.fire({
                                icon: 'success',
                                title: 'Successfully Added to the cart',
                                showConfirmButton: true,
                                timer: 3000
                            });
                        } else {
                            Swal.fire({
                                icon: 'warning',
                                title: 'Not enough stock',
                                showConfirmButton: true,
                                timer: 3000
                            });
                        }
                    }
                })
                .catch((error) => {
                    console.error('Error fetching user cart data:', error);
                });
        } else {
            Swal.fire({
                icon: 'warning',
                title: 'Log in to use cart',
                showConfirmButton: true,
                timer: 3000
            });
        }
    };

    const openBigmodal = (productID) => {
        const selectedProduct = tableData.find((product) => product.key === productID);
        setBigmodal(true);
        setModalProduct(selectedProduct);
        setQuantity(1); // Reset quantity to 1 when opening modal
    };

    const incrementQuantity = () => {
        setQuantity(prevQuantity => prevQuantity + 1);
    };

    const decrementQuantity = () => {
        if (quantity > 1) {
            setQuantity(prevQuantity => prevQuantity - 1);
        }
    };

    const openBuyNowModal = (productID) => {
        if (loggedinuid) {
            const selectedProduct = tableData.find((product) => product.key === productID);
            setBuyNowModal(true);
            setBuyNowProduct(selectedProduct);
            setBuyNowQuantity(1);
        } else {
            Swal.fire({
                icon: 'warning',
                title: 'Log in to proceed',
                showConfirmButton: true,
                timer: 3000
            });
        }
    };

    const incrementBuyNowQuantity = () => {
        setBuyNowQuantity(prevQuantity => prevQuantity + 1);
    };

    const decrementBuyNowQuantity = () => {
        if (buyNowQuantity > 1) {
            setBuyNowQuantity(prevQuantity => prevQuantity - 1);
        }
    };

    const placeBuyNowOrder = async () => {
        const firstName = document.getElementById('buyNowFirstName').value;
        const lastName = document.getElementById('buyNowLastName').value;
        const city = document.getElementById('buyNowCity').value;
        const state = document.getElementById('buyNowState').value;
        const address = document.getElementById('buyNowAddress').value;
        const pincode = document.getElementById('buyNowPincode').value;
        const phone = document.getElementById('buyNowPhone').value;

        if (!firstName || !lastName || !city || !state || !address || !pincode || !phone) {
            Swal.fire({
                icon: 'error',
                title: 'Please fill in all the fields',
                showConfirmButton: true,
            });
            return;
        }

        // Check stock availability
        if (stockAvailability[buyNowProduct.key] < buyNowQuantity) {
            Swal.fire({
                icon: 'error',
                title: `Not enough stock available for ${buyNowProduct.name}`,
                text: `Available stock: ${stockAvailability[buyNowProduct.key]}`,
                showConfirmButton: true,
            });
            return;
        }

        Swal.fire({
            html: `
                <div class="p-5">
                    <div class="spinner-border text-dark" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                </div>
            `,
            showConfirmButton: false,
            background: 'transparent',
            timer: 3000
        });

        const orderDate = new Date().toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });

        const productDetails = [{
            key: buyNowProduct.key,
            productID: buyNowProduct.key,
            productImage: buyNowProduct.imageURL,
            productName: buyNowProduct.name,
            productPrice: buyNowProduct.price,
            quantity: buyNowQuantity,
        }];

        let totalPrice = buyNowProduct.price * buyNowQuantity;
        let totalWithGST = totalPrice + (totalPrice * 0.18);
        const shippingCost = totalPrice < 500 ? 50 : 0;
        totalWithGST += shippingCost;

        const orderDetails = {
            orderDate,
            items: productDetails,
            total: totalPrice,
            grandTotal: totalWithGST,
            paymentMethod: "cod",
            uid: loggedinuid,
            orderstatus: "Processing",
            address: {
                firstName,
                lastName,
                city,
                state,
                address,
                pincode,
                phone,
            }
        };

        try {
            const ordersRef = ref(db, 'orders');
            await push(ordersRef, orderDetails);

            // Update stock
            const currentStock = stockAvailability[buyNowProduct.key];
            const updatedStock = currentStock - buyNowQuantity;
            await set(ref(db, `products/${buyNowProduct.key}/stock`), updatedStock);

            Swal.fire({
                icon: 'success',
                title: 'Order Placed Successfully',
                showConfirmButton: true,
            });

            setBuyNowModal(false);
            setBuyNowProduct(null);
            setBuyNowQuantity(1);
        } catch (error) {
            console.error('Error placing order:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error placing order',
                showConfirmButton: true,
            });
        }
    };

    return (
        <div>
            <section id="Featured" className="my-5 pb-5">
                <div className="row mx-auto container-fluid">
                    {tableData.map((entry) => {
                        const hasPrice = typeof entry.price !== 'undefined' && entry.price !== null && entry.price !== '';
                        const hasStock = typeof entry.stock !== 'undefined' && entry.stock !== null;
                        const unit = entry.unit ? `/${entry.unit}` : (entry.type === 'Pipes' ? '/Meter' : '');
                        const imageSrc = entry.imageURL || 'https://via.placeholder.com/300x200?text=No+Image';
                        const rankVal = typeof entry.rank === 'number' ? entry.rank : parseFloat(entry.rank);
                        const safeRank = isNaN(rankVal) ? 0 : Math.max(0, Math.min(5, rankVal));

                        return (
                            <div className="product text-center col-lg-3 col-md-6 col-12" key={entry.key} >
                                <img
                                    className="mb-3"
                                    src={imageSrc}
                                    style={{ height: "200px", width: "auto", objectFit: 'contain' }}
                                    alt={entry.name || 'Product'}
                                    onClick={() => openBigmodal(entry.key)}
                                />
                                {entry.name && <h5 className="p-name">{entry.name}</h5>}
                                {entry.brand && <div className="text-muted small">{entry.brand}</div>}
                                {hasPrice && <h4 className="p-price">₹{entry.price} {unit}</h4>}
                                {safeRank > 0 && (
                                    <div className="mb-2" aria-label={`Rank ${safeRank}`}>
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <i key={i} className={`bi ${i < Math.round(safeRank) ? 'bi-star-fill text-warning' : 'bi-star text-secondary'}`}></i>
                                        ))}
                                    </div>
                                )}
                                {hasStock && (
                                    entry.stock === 0 ? (
                                        <p style={{ color: 'red' }}>Out of Stock</p>
                                    ) : (
                                        entry.stock <= 10 ? (
                                            <p style={{ color: 'green' }}>Hurry Only {entry.stock} Stock Remaining</p>
                                        ) : null
                                    )
                                )}
                                <br />
                                <button className="buy-btn my-2 me-2" onClick={() => addtocart(entry.key, quantity)} disabled={hasStock && entry.stock === 0}>Add to Cart</button>
                                <button className="buy-btn my-2" onClick={() => openBuyNowModal(entry.key)} disabled={hasStock && entry.stock === 0}>Buy Now</button>
                            </div>
                        );
                    })}


                </div>
            </section>
            {bigmodal && modalProduct && (
                <div>
                    <div className="modal d-block border-0" role="dialog" style={{ display: 'block', background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(3px)' }}>
                        <div className="modal-dialog modal-fullscreen border-0 modal-dialog-centered ">
                            <div className="modal-content text-bg-green border-0 rounded-4">
                                <div className="modal-body" >
                                    <div className='d-flex flex-row justify-content-between pb-3'>
                                        <h5 className='animate__animated animate__fadeInDown text-center fw-bold display-6'>Product Info</h5>
                                        <h5 className='animate__animated animate__fadeInUp' onClick={() => setBigmodal(false)}>
                                            <i className="bi bi-x-circle-fill"></i>
                                        </h5>
                                    </div>
                                    <div>
                                        <div>
                                            <section className="sproduct container mb-3 ">
                                                <div className="row mt-5">
                                                    <div className="col-lg-5 col-md-12 col-12">
                                                        <img className="img-fluid w-50" src={modalProduct.imageURL} id="MainImg" alt="" />
                                                    </div>

                                                    <div className="col-lg-6 col-md-12 col-12">

                                                        <div className='d-flex flex-row justify-content-between mt-3'>
                                                            <h3> {modalProduct.name || 'Product'}</h3>
                                                        </div>

                                                        <div className='row my-2 pt-5'>
                                                            <div className='col'>
                                                                {typeof modalProduct.price !== 'undefined' && (
                                                                    <h2>₹{modalProduct.price} {modalProduct.unit ? `/${modalProduct.unit}` : (modalProduct.type === 'Wires' ? '' : '/Meter')}</h2>
                                                                )}
                                                                {typeof modalProduct.rank !== 'undefined' && (
                                                                    <div className="mt-2" aria-label={`Rank ${modalProduct.rank}`}>
                                                                        {Array.from({ length: 5 }).map((_, i) => (
                                                                            <i key={i} className={`bi ${i < Math.round(parseFloat(modalProduct.rank) || 0) ? 'bi-star-fill text-warning' : 'bi-star text-secondary'}`}></i>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                                {modalProduct.brand && (
                                                                    <div className="mt-2 text-muted">Brand: {modalProduct.brand}</div>
                                                                )}
                                                                {modalProduct.type && (
                                                                    <div className="text-muted">Type: {modalProduct.type}</div>
                                                                )}
                                                                {typeof modalProduct.stock !== 'undefined' && (
                                                                    <div className="text-muted">Availability: {modalProduct.stock > 0 ? `${modalProduct.stock} in stock` : 'Out of stock'}</div>
                                                                )}
                                                            </div>
                                                            <div className='col d-flex flex-column justify-content-end align-items-end'>
                                                                <div className="quantity-selector">
                                                                    <button className="quantity-btn" onClick={decrementQuantity}>-</button>
                                                                    <input className="quantity-input" type="number" value={quantity} readOnly />
                                                                    <button className="quantity-btn" onClick={incrementQuantity}>+</button>
                                                                </div>
                                                                <div>
                                                                    <button className="buy-btn btn-lg m-3" onClick={() => addtocart(modalProduct.key, quantity)} disabled={typeof modalProduct.stock !== 'undefined' && modalProduct.stock === 0}>Add to cart</button>
                                                                </div>
                                                            </div>
                                                        </div>


                                                        {modalProduct.info && (
                                                            <>
                                                                <h4 className="mt-5">Product Description</h4>
                                                                <span>{modalProduct.info}</span>
                                                            </>
                                                        )}
                                                        {Array.isArray(modalProduct.features) && modalProduct.features.length > 0 && (
                                                            <>
                                                                <h5 className="mt-4">Features</h5>
                                                                <ul>
                                                                    {modalProduct.features.map((f, idx) => (
                                                                        <li key={idx}>{f}</li>
                                                                    ))}
                                                                </ul>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </section>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {buyNowModal && buyNowProduct && (
                <div>
                    <div className="modal d-block border-0" role="dialog" style={{ display: 'block', background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(3px)' }}>
                        <div className="modal-dialog modal-fullscreen border-0 modal-dialog-centered">
                            <div className="modal-content text-bg-green border-0 rounded-4">
                                <div className="modal-body">
                                    <div className='d-flex flex-row justify-content-between pb-3'>
                                        <h5 className='animate__animated animate__fadeInDown text-center fw-bold'>Order Confirmation</h5>
                                        <h5 className='animate__animated animate__fadeInUp' onClick={() => setBuyNowModal(false)}>
                                            <i className="bi bi-x-circle-fill"></i>
                                        </h5>
                                    </div>

                                    <div className='d-flex flex-column justify-content-between' style={{ height: "80vh" }}>
                                        <div>
                                            <div className='container pb-5'>
                                                <div className="row">
                                                    <div className="col-lg-6 col-12">
                                                        <form>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowFirstName" className="form-label">First Name</label>
                                                                <input type="text" className="form-control" id="buyNowFirstName" required />
                                                            </div>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowLastName" className="form-label">Last Name</label>
                                                                <input type="text" className="form-control" id="buyNowLastName" required />
                                                            </div>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowCity" className="form-label">City</label>
                                                                <input type="text" className="form-control" id="buyNowCity" required />
                                                            </div>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowState" className="form-label">State</label>
                                                                <input type="text" className="form-control" id="buyNowState" required />
                                                            </div>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowAddress" className="form-label">Address</label>
                                                                <textarea className="form-control" id="buyNowAddress" required></textarea>
                                                            </div>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowPincode" className="form-label">Pincode</label>
                                                                <input type="text" className="form-control" id="buyNowPincode" required />
                                                            </div>
                                                            <div className='mb-3'>
                                                                <label htmlFor="buyNowPhone" className="form-label">Phone</label>
                                                                <input type="text" className="form-control" id="buyNowPhone" required />
                                                            </div>
                                                        </form>
                                                    </div>

                                                    <div className="col-lg-6 col-12 py-5 border rounded">
                                                        <div>
                                                            <h4>Your Order</h4>
                                                            <h5 className='text-coral pt-2 pb-3'>Product</h5>
                                                            <div className="d-flex align-items-center mb-3">
                                                                <img src={buyNowProduct.imageURL} alt={buyNowProduct.name} style={{ width: "80px", height: "auto" }} />
                                                                <div className="ms-3">
                                                                    <h5>{buyNowProduct.name}</h5>
                                                                    <p>Quantity: {buyNowQuantity}</p>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <div className="d-flex justify-content-between">
                                                                <h6 className='text-coral'>Subtotal</h6>
                                                                <p>₹ {buyNowProduct.price * buyNowQuantity}</p>
                                                            </div>
                                                            <div className="d-flex justify-content-between">
                                                                <h6 className='text-dark'>GST (18%)</h6>
                                                                <p>₹ {(buyNowProduct.price * buyNowQuantity * 0.18).toFixed(2)}</p>
                                                            </div>
                                                            <div className="d-flex justify-content-between">
                                                                <h6 className='text-dark'>Shipping Cost</h6>
                                                                <p>{buyNowProduct.price * buyNowQuantity < 500 ? "₹ 50" : "Free"}</p>
                                                            </div>
                                                            <div className="d-flex justify-content-between">
                                                                <h6 className='text-dark fw-bold'>Total</h6>
                                                                <p className='fw-bold'>₹ {(buyNowProduct.price * buyNowQuantity + (buyNowProduct.price * buyNowQuantity * 0.18) + (buyNowProduct.price * buyNowQuantity < 500 ? 50 : 0)).toFixed(2)}</p>
                                                            </div>
                                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                                <h6 className='text-coral fw-bold'>Quantity:</h6>
                                                                <div className="quantity-selector">
                                                                    <button className="quantity-btn" onClick={decrementBuyNowQuantity}>-</button>
                                                                    <input className="quantity-input" type="number" value={buyNowQuantity} readOnly />
                                                                    <button className="quantity-btn" onClick={incrementBuyNowQuantity}>+</button>
                                                                </div>
                                                            </div>
                                                            <div>
                                                                <button onClick={() => placeBuyNowOrder()} className="btn w-100 btn-success fw-bold text-white animate__animated animate__fadeInUp">Place Order</button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductInfo;
