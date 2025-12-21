import React from 'react';

const About = () => {
    return (
        <div className="container mt-0 pb-2">
            <div className="row align-items-center">
                <div className="col-lg-6 d-flex align-items-center">
                    <div>
                        <h2 className="mb-4">About Us</h2>
                        <p className="text-muted">
                            EGC is your one-stop destination for all electrical gadgets needs. With a wide range of products and top-notch customer service, we strive to make your shopping experience seamless and convenient.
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
                <div className="col-lg-6">
                <div className='row my-5'>
                <div className='col-12 col-lg-6'>
                    <section id="contact-details" className="section-p1 container">
                        <div className="details">
                            <span className='fw-bold'>GET IN TOUCH</span>
                            <h2>Visit our store or contact us today</h2>
                            <h3>Location</h3>
                            <div>
                                <li>
                                    <i className="fa fa-map" />
                                    <p>20 Cooper Square, New York, NY 10003, USA</p>
                                </li>
                                <li>
                                    <i className="fa fa-envelope" />
                                    <p>sivaprofessional182004@gmail.com</p>
                                </li>
                                <li>
                                    <i className="fa fa-phone" />
                                    <p>Phone : (252) 258-3799 <br /><br />
                                        Office : (717) 550-1675</p>
                                </li>
                                <li>
                                    <i className="fa fa-clock" />
                                    <p>Monday to Saturday : 7:00 AM - 10:00 PM <br /><br />
                                        Sunday : 7:00 AM - 2:30 PM
                                    </p>
                                </li>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
                </div>
            </div>

            
        </div>
    );
};

export default About;