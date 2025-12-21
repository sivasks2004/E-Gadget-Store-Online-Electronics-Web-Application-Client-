import React, { useEffect, useState } from 'react';
import ProductInfo from './ProductInfo';
import { db } from '../firebase';
import { ref, get } from 'firebase/database';

const Products = () => {
    const [selectedProduct, setSelectedProduct] = useState('');
    const [tableData, setTableData] = useState([]);
    const [filteredData, setFilteredData] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [selectedType, setSelectedType] = useState('');
    const [selectedBrand, setSelectedBrand] = useState('');
    const [priceRange, setPriceRange] = useState({ min: 0, max: 10000 });
    const [priceSliderMax, setPriceSliderMax] = useState(10000);
    const [minRating, setMinRating] = useState(0);
    const [availability, setAvailability] = useState('');
    const [arrivalWindow, setArrivalWindow] = useState(''); // '', '20', '30'
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const normalizeBrandValue = (val) => (val ?? '').toString().trim();
    const uniqueProductTypes = [...new Set(tableData.map(product => product.type))];
    const uniqueBrands = [...new Set(
        (filteredData.length ? filteredData : tableData)
            .map(product => normalizeBrandValue(product.brand ?? product.Brand ?? product.brandName))
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    const handleProductClick = (productName) => { 
        setSelectedProduct(productName);
        setSearchText('');
        setSelectedType('');
        handleSearch('', '', productName, selectedBrand, priceRange, minRating, availability, arrivalWindow);
    };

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
                    setTableData(dataEntries);
                    setFilteredData(dataEntries);

                    // Initialize price slider bounds based on data
                    const prices = dataEntries
                        .map(p => parseFloat(p.price))
                        .filter(n => !Number.isNaN(n) && Number.isFinite(n));
                    const computedMax = prices.length ? Math.ceil(Math.max(...prices)) : 10000;
                    const computedMin = prices.length ? Math.floor(Math.min(...prices)) : 0;
                    setPriceSliderMax(computedMax);
                    setPriceRange({ min: computedMin >= 0 ? 0 : computedMin, max: computedMax });
                }
            })
            .catch((error) => {
                console.error('Error fetching data:', error);
            });
    };

    const handleSearch = (searchQuery, selectedTypeFilter, categoryFilter, brandFilter = '', price = priceRange, rating = minRating, avail = availability, arrivals = arrivalWindow) => {
        // Ensure range is valid
        const safePrice = {
            min: Number.isFinite(price.min) ? price.min : 0,
            max: Number.isFinite(price.max) ? price.max : priceSliderMax
        };
        if (safePrice.min > safePrice.max) {
            const tmp = safePrice.min;
            safePrice.min = safePrice.max;
            safePrice.max = tmp;
        }

        let filteredItems = tableData;

        const parseItemDate = (item) => {
            const candidates = [
                item.createdAt,
                item.created_at,
                item.created,
                item.createdOn,
                item.createdDate,
                item.addedAt,
                item.dateAdded,
                item.updatedAt,
                item.date,
                item.timestamp
            ];

            const parseDMY = (val) => {
                if (typeof val !== 'string') return undefined;
                const cleaned = val.replace(/\./g, '-').replace(/\//g, '-');
                const parts = cleaned.split('-');
                if (parts.length !== 3) return undefined;
                const [p1, p2, p3] = parts.map(Number);
                if ([p1, p2, p3].some(Number.isNaN)) return undefined;
                // Detect format: dd-mm-yyyy or yyyy-mm-dd
                let day, month, year;
                if (p1 > 31) {
                    year = p1; month = p2; day = p3;
                } else if (p3 > 31) {
                    day = p1; month = p2; year = p3;
                } else {
                    return undefined;
                }
                const d = new Date(year, month - 1, day);
                return isNaN(d.getTime()) ? undefined : d;
            };

            const fromNumber = (n) => {
                // Detect seconds vs milliseconds
                const num = Number(n);
                if (Number.isNaN(num)) return undefined;
                const ms = num < 1e12 ? num * 1000 : num; // seconds -> ms
                const d = new Date(ms);
                return isNaN(d.getTime()) ? undefined : d;
            };

            for (const c of candidates) {
                if (!c) continue;
                if (typeof c === 'number') {
                    const d = fromNumber(c);
                    if (d) return d;
                } else if (typeof c === 'string') {
                    // Try numeric string first
                    const numParsed = fromNumber(c);
                    if (numParsed) return numParsed;
                    const parsedDMY = parseDMY(c);
                    if (parsedDMY) return parsedDMY;
                    // Fallback ISO/date string
                    const d = new Date(c);
                    if (!isNaN(d.getTime())) return d;
                } else if (typeof c === 'object') {
                    // Firestore Timestamp-like { seconds, nanoseconds } or has toDate()
                    if (typeof c.toDate === 'function') {
                        const d = c.toDate();
                        if (d && !isNaN(d.getTime())) return d;
                    }
                    if (typeof c.seconds === 'number') {
                        const d = new Date(c.seconds * 1000);
                        if (!isNaN(d.getTime())) return d;
                    }
                    // Some backends may use { milliseconds }
                    if (typeof c.milliseconds === 'number') {
                        const d = new Date(c.milliseconds);
                        if (!isNaN(d.getTime())) return d;
                    }
                }
            }
            return undefined;
        };

        if (categoryFilter) {
            filteredItems = filteredItems.filter((item) =>
                (item.type || '').toLowerCase() === categoryFilter.toLowerCase()
            );
        }

        if (searchQuery) {
            filteredItems = filteredItems.filter((item) =>
                (item.name || '').toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        if (selectedTypeFilter) {
            filteredItems = filteredItems.filter((item) =>
                (item.type || '').toLowerCase() === selectedTypeFilter.toLowerCase()
            );
        }

        const brandFilterNorm = normalizeBrandValue(brandFilter).toLowerCase();
        if (brandFilterNorm) {
            filteredItems = filteredItems.filter((item) => {
                const itemBrand = normalizeBrandValue(item.brand ?? item.Brand ?? item.brandName).toLowerCase();
                return itemBrand === brandFilterNorm;
            });
        }

        if (safePrice.min !== 0 || safePrice.max !== priceSliderMax) {
            filteredItems = filteredItems.filter((item) => {
                const itemPrice = parseFloat(item.price);
                if (Number.isNaN(itemPrice)) return true; // keep if price unknown
                return itemPrice >= safePrice.min && itemPrice <= safePrice.max;
            });
        }

        if (rating > 0) {
            filteredItems = filteredItems.filter((item) => {
                const r = typeof item.rank === 'number' ? item.rank : parseFloat(item.rank);
                const val = Number.isNaN(r) ? 0 : r;
                return val >= rating;
            });
        }

        if (avail) {
            filteredItems = filteredItems.filter((item) => {
                if (avail === 'inStock') {
                    return item.stock > 0;
                } else if (avail === 'outOfStock') {
                    return item.stock === 0;
                }
                return true;
            });
        }

        if (arrivals) {
            const days = parseInt(arrivals, 10);
            if (!Number.isNaN(days)) {
                const now = Date.now();
                const cutoff = now - days * 24 * 60 * 60 * 1000;
                filteredItems = filteredItems.filter((item) => {
                    const d = parseItemDate(item);
                    if (!d) return false;
                    return d.getTime() >= cutoff;
                });
            }
        }

        setFilteredData(filteredItems);
    };


    return (
        <div className='container-fluid'>
            <div className="row">
                {/* Desktop Filters Sidebar */}
                <div className="col-auto col-sm-2 bg-white d-flex flex-column justify-content-between min-vh-100 d-none d-sm-flex">
                    <div className="mt-2">
                        <div className='text-center'>
                            <a className="text-decoration-none d-flex align-items-center text-black" role="button">
                                <span>Filters</span>
                            </a>
                            <hr className='mx-auto'></hr>
                        </div>

                        {/* Brand Filter */}
                        <div className='mb-4 ps-3'>
                            <h6 className='fw-bold'>Brand</h6>
                            <select
                                value={selectedBrand}
                                onChange={(e) => {
                                    setSelectedBrand(e.target.value);
                                    handleSearch(searchText, selectedType, '', e.target.value, priceRange, minRating, availability, arrivalWindow);
                                }}
                                className='form-select form-select-sm'
                            >
                                <option value="">All Brands</option>
                                {uniqueBrands.map(brand => (
                                    <option key={brand} value={brand}>{brand}</option>
                                ))}
                            </select>
                        </div>

                        {/* Price Range Filter */}
                        <div className='mb-4 ps-3'>
                            <h6 className='fw-bold'>Price Range</h6>
                            <label className='form-label small'>Min: ₹{priceRange.min}</label>
                            <input
                                type="range"
                                className='form-range'
                                min={0}
                                max={priceSliderMax}
                                value={priceRange.min}
                                onChange={(e) => {
                                    const newRange = { ...priceRange, min: parseInt(e.target.value) };
                                    setPriceRange(newRange);
                                    handleSearch(searchText, selectedType, '', selectedBrand, newRange, minRating, availability, arrivalWindow);
                                }}
                            />
                            <label className='form-label small mt-2'>Max: ₹{priceRange.max}</label>
                            <input
                                type="range"
                                className='form-range'
                                min={0}
                                max={priceSliderMax}
                                value={priceRange.max}
                                onChange={(e) => {
                                    const newRange = { ...priceRange, max: parseInt(e.target.value) };
                                    setPriceRange(newRange);
                                    handleSearch(searchText, selectedType, '', selectedBrand, newRange, minRating, availability, arrivalWindow);
                                }}
                            />
                        </div>

                        {/* Rating Filter (by Rank) */}
                        <div className='mb-4 ps-3'>
                            <h6 className='fw-bold'>Minimum Rank</h6>
                            <select
                                value={minRating}
                                onChange={(e) => {
                                    setMinRating(parseFloat(e.target.value));
                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, parseFloat(e.target.value), availability, arrivalWindow);
                                }}
                                className='form-select form-select-sm'
                            >
                                <option value="0">Any</option>
                                <option value="1">Rank 1+</option>
                                <option value="2">Rank 2+</option>
                                <option value="3">Rank 3+</option>
                                <option value="4">Rank 4+</option>
                                <option value="5">Rank 5</option>
                            </select>
                        </div>

                        {/* Availability Filter */}
                        <div className='mb-4 ps-3'>
                            <h6 className='fw-bold'>Availability</h6>
                            <div className='form-check'>
                                <input
                                    className='form-check-input'
                                    type="radio"
                                    name="availability"
                                    value=""
                                    checked={availability === ''}
                                    onChange={(e) => {
                                        setAvailability(e.target.value);
                                        handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, e.target.value, arrivalWindow);
                                    }}
                                    id="availAll"
                                />
                                <label className='form-check-label' htmlFor="availAll">
                                    All
                                </label>
                            </div>
                            <div className='form-check'>
                                <input
                                    className='form-check-input'
                                    type="radio"
                                    name="availability"
                                    value="inStock"
                                    checked={availability === 'inStock'}
                                    onChange={(e) => {
                                        setAvailability(e.target.value);
                                        handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, e.target.value, arrivalWindow);
                                    }}
                                    id="inStock"
                                />
                                <label className='form-check-label' htmlFor="inStock">
                                    In Stock
                                </label>
                            </div>
                            <div className='form-check'>
                                <input
                                    className='form-check-input'
                                    type="radio"
                                    name="availability"
                                    value="outOfStock"
                                    checked={availability === 'outOfStock'}
                                    onChange={(e) => {
                                        setAvailability(e.target.value);
                                        handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, e.target.value, arrivalWindow);
                                    }}
                                    id="outOfStock"
                                />
                                <label className='form-check-label' htmlFor="outOfStock">
                                    Out of Stock
                                </label>
                            </div>
                        </div>

                        {/* New Arrivals*/}
                        <div className='mb-4 ps-3'>
                            <h6 className='fw-bold'>New Arrivals</h6>
                            <div className='form-check'>
                                <input
                                    className='form-check-input'
                                    type='radio'
                                    name='arrivals'
                                    value=''
                                    checked={arrivalWindow === ''}
                                    onChange={(e) => {
                                        setArrivalWindow(e.target.value);
                                        handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, availability, e.target.value);
                                    }}
                                    id='arrAny'
                                />
                                <label className='form-check-label' htmlFor='arrAny'>Any</label>
                            </div>
                            <div className='form-check'>
                                <input
                                    className='form-check-input'
                                    type='radio'
                                    name='arrivals'
                                    value='20'
                                    checked={arrivalWindow === '20'}
                                    onChange={(e) => {
                                        setArrivalWindow(e.target.value);
                                        handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, availability, e.target.value);
                                    }}
                                    id='arr20'
                                />
                                <label className='form-check-label' htmlFor='arr20'>Last 20 days</label>
                            </div>
                            <div className='form-check'>
                                <input
                                    className='form-check-input'
                                    type='radio'
                                    name='arrivals'
                                    value='30'
                                    checked={arrivalWindow === '30'}
                                    onChange={(e) => {
                                        setArrivalWindow(e.target.value);
                                        handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, availability, e.target.value);
                                    }}
                                    id='arr30'
                                />
                                <label className='form-check-label' htmlFor='arr30'>Last 30 days</label>
                            </div>
                        </div> 
                    </div>
                </div> 

                <main role="main" className="col-md-10 px-md-4 col-sm-10 col-12">

                    {/* Mobile Filter Drawer Modal */}
                    {showMobileFilters && (
                        <div className='position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-sm-none' 
                            style={{ zIndex: 1040 }}
                            onClick={() => setShowMobileFilters(false)}>
                            <div className='position-fixed start-0 top-0 h-100 bg-white' 
                                style={{ width: '80%', maxWidth: '300px', zIndex: 1050 }}
                                onClick={(e) => e.stopPropagation()}>
                                <div className='p-3 border-bottom d-flex justify-content-between align-items-center'>
                                    <h5 className='mb-0'>Filters</h5>
                                    <button 
                                        className='btn btn-sm btn-close'
                                        onClick={() => setShowMobileFilters(false)}
                                    ></button>
                                </div>
                                <div className='p-3 overflow-y-auto' style={{ height: 'calc(100% - 60px)' }}>

                                    {/* Brand Filter */}
                                    <div className='mb-4'>
                                        <h6 className='fw-bold'>Brand</h6>
                                        <select
                                            value={selectedBrand}
                                            onChange={(e) => {
                                                setSelectedBrand(e.target.value);
                                                handleSearch(searchText, selectedType, '', e.target.value, priceRange, minRating, availability, arrivalWindow);
                                            }}
                                            className='form-select form-select-sm'
                                        >
                                            <option value="">All Brands</option>
                                            {uniqueBrands.map(brand => (
                                                <option key={brand} value={brand}>{brand}</option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Price Range Filter */}
                                    <div className='mb-4'>
                                        <h6 className='fw-bold'>Price Range</h6>
                                        <label className='form-label small'>Min: ₹{priceRange.min}</label>
                                        <input
                                            type="range"
                                            className='form-range'
                                            min={0}
                                            max={priceSliderMax}
                                            value={priceRange.min}
                                            onChange={(e) => {
                                                const newRange = { ...priceRange, min: parseInt(e.target.value) };
                                                setPriceRange(newRange);
                                                handleSearch(searchText, selectedType, '', selectedBrand, newRange, minRating, availability, arrivalWindow);
                                            }}
                                        />
                                        <label className='form-label small mt-2'>Max: ₹{priceRange.max}</label>
                                        <input
                                            type="range"
                                            className='form-range'
                                            min={0}
                                            max={priceSliderMax}
                                            value={priceRange.max}
                                            onChange={(e) => {
                                                const newRange = { ...priceRange, max: parseInt(e.target.value) };
                                                setPriceRange(newRange);
                                                handleSearch(searchText, selectedType, '', selectedBrand, newRange, minRating, availability, arrivalWindow);
                                            }}
                                        />
                                    </div>

                                    {/* Rating Filter */}
                                    <div className='mb-4'>
                                        <h6 className='fw-bold'>Minimum Rank</h6>
                                        <select
                                            value={minRating}
                                            onChange={(e) => {
                                                setMinRating(parseFloat(e.target.value));
                                                handleSearch(searchText, selectedType, '', selectedBrand, priceRange, parseFloat(e.target.value), availability, arrivalWindow);
                                            }}
                                            className='form-select form-select-sm'
                                        >
                                            <option value="0">Any</option>
                                            <option value="1">Rank 1+</option>
                                            <option value="2">Rank 2+</option>
                                            <option value="3">Rank 3+</option>
                                            <option value="4">Rank 4+</option>
                                            <option value="5">Rank 5</option>
                                        </select>
                                    </div>

                                    {/* Availability Filter */}
                                    <div className='mb-4'>
                                        <h6 className='fw-bold'>Availability</h6>
                                        <div className='form-check'>
                                            <input
                                                className='form-check-input'
                                                type="radio"
                                                name="availability-mobile"
                                                value=""
                                                checked={availability === ''}
                                                onChange={(e) => {
                                                    setAvailability(e.target.value);
                                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, e.target.value, arrivalWindow);
                                                }}
                                                id="availAll-mobile"
                                            />
                                            <label className='form-check-label' htmlFor="availAll-mobile">All</label>
                                        </div>
                                        <div className='form-check'>
                                            <input
                                                className='form-check-input'
                                                type="radio"
                                                name="availability-mobile"
                                                value="inStock"
                                                checked={availability === 'inStock'}
                                                onChange={(e) => {
                                                    setAvailability(e.target.value);
                                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, e.target.value, arrivalWindow);
                                                }}
                                                id="inStock-mobile"
                                            />
                                            <label className='form-check-label' htmlFor="inStock-mobile">In Stock</label>
                                        </div>
                                        <div className='form-check'>
                                            <input
                                                className='form-check-input'
                                                type="radio"
                                                name="availability-mobile"
                                                value="outOfStock"
                                                checked={availability === 'outOfStock'}
                                                onChange={(e) => {
                                                    setAvailability(e.target.value);
                                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, e.target.value, arrivalWindow);
                                                }}
                                                id="outOfStock-mobile"
                                            />
                                            <label className='form-check-label' htmlFor="outOfStock-mobile">Out of Stock</label>
                                        </div>
                                    </div>

                                    {/* New Arrivals */}
                                    <div className='mb-4'>
                                        <h6 className='fw-bold'>New Arrivals</h6>
                                        <div className='form-check'>
                                            <input
                                                className='form-check-input'
                                                type='radio'
                                                name='arrivals-mobile'
                                                value=''
                                                checked={arrivalWindow === ''}
                                                onChange={(e) => {
                                                    setArrivalWindow(e.target.value);
                                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, availability, e.target.value);
                                                }}
                                                id='arrAny-mobile'
                                            />
                                            <label className='form-check-label' htmlFor='arrAny-mobile'>Any</label>
                                        </div>
                                        <div className='form-check'>
                                            <input
                                                className='form-check-input'
                                                type='radio'
                                                name='arrivals-mobile'
                                                value='20'
                                                checked={arrivalWindow === '20'}
                                                onChange={(e) => {
                                                    setArrivalWindow(e.target.value);
                                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, availability, e.target.value);
                                                }}
                                                id='arr20-mobile'
                                            />
                                            <label className='form-check-label' htmlFor='arr20-mobile'>Last 20 days</label>
                                        </div>
                                        <div className='form-check'>
                                            <input
                                                className='form-check-input'
                                                type='radio'
                                                name='arrivals-mobile'
                                                value='30'
                                                checked={arrivalWindow === '30'}
                                                onChange={(e) => {
                                                    setArrivalWindow(e.target.value);
                                                    handleSearch(searchText, selectedType, '', selectedBrand, priceRange, minRating, availability, e.target.value);
                                                }}
                                                id='arr30-mobile'
                                            />
                                            <label className='form-check-label' htmlFor='arr30-mobile'>Last 30 days</label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="container text-center py-2">
                        <div className="container mt-4 mb-2">
                            {/* First Row: Filter Button + Search Input */}
                            <div className='row mb-3 g-2'>
                                <div className='col-auto d-sm-none'>
                                    <button 
                                        className='btn btn-outline-dark px-3'
                                        onClick={() => setShowMobileFilters(true)}
                                        style={{ height: '100%' }}
                                    >
                                        ⋮
                                    </button>
                                </div>
                                <div className='col col-sm-6'>
                                    <div className='input-group'>
                                        <input
                                            type="text"
                                            placeholder="Search product name..."
                                            className='form-control'
                                            value={searchText}
                                            onChange={(e) => {
                                                setSearchText(e.target.value);
                                                setSelectedProduct('');
                                                handleSearch(e.target.value, selectedType, '', selectedBrand, priceRange, minRating, availability, arrivalWindow);
                                            }}
                                        />
                                    </div>
                                </div>
                                {/* Desktop Type Filter - same row as search */}
                                <div className='col-md-6 d-none d-sm-block'>
                                    <select
                                        value={selectedType}
                                        onChange={(e) => {
                                            setSelectedType(e.target.value);
                                            handleSearch(searchText, e.target.value, selectedProduct, selectedBrand, priceRange, minRating, availability, arrivalWindow);
                                        }}
                                        className='form-select'
                                    >
                                        <option value="">All Types</option>
                                        {uniqueProductTypes.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            
                            {/* Second Row: Type Filter (Mobile Only) */}
                            <div className='row mb-3 d-sm-none'>
                                <div className='col-12'>
                                    <select
                                        value={selectedType}
                                        onChange={(e) => {
                                            setSelectedType(e.target.value);
                                            handleSearch(searchText, e.target.value, selectedProduct, selectedBrand, priceRange, minRating, availability, arrivalWindow);
                                        }}
                                        className='form-select'
                                    >
                                        <option value="">All Types</option>
                                        {uniqueProductTypes.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                        <h3 className='pt-5'>Our Featured Products</h3>
                        <hr className="mx-auto" />
                        <p>Here you can check our new products with fair prices</p>
                    </div>

                    {/* Render Products: filtered by search and all filters */}
                    {filteredData.length === 0 ? (
                        <div className="py-5 text-center text-muted">No products found. Try adjusting filters.</div>
                    ) : (
                        [...new Set(filteredData.map(product => product.type))].map((type) => (
                            <ProductInfo key={type || 'all'} productType={type} products={filteredData} />
                        ))
                    )}
                </main>

            </div>
        </div>
    );
};

export default Products;
