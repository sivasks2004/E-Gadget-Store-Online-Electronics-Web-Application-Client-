import React, { useRef } from 'react'
import { onValue, ref, push } from 'firebase/database';
import { db } from '../firebase';
import Swal from 'sweetalert2';

const Contact = () => {


  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const subjectRef = useRef(null);
  const messageRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = {
      name: nameRef.current.value,
      email: emailRef.current.value,
      subject: subjectRef.current.value,
      message: messageRef.current.value,
    };

    // Push data to the Realtime Database
    const databaseRef = ref(db, 'contactForms');
    push(databaseRef, formData);

    Swal.fire({
      icon: "success",
      title: "Submitted Successfully",
      showConfirmButton: true, confirmButtonColor: 'black', confirmButtonColor: 'black',
      timer: 3000
    })
    nameRef.current.value = '';
    emailRef.current.value = '';
    subjectRef.current.value = '';
    messageRef.current.value = '';
  };


  return (
    <div className='container pb-5 my-5'>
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
        <div className='col-12 col-lg-6'>
          <div className="map pt-5">
            <iframe
              src=""
              className='w-100'
              height={450}
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>



    </div>
  )
}

export default Contact