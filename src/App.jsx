
import './App.css'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
const services = [
  {
    icon: '💻',
    title: 'Laptop & Desktop',
    description: 'Laptop and desktop repair, Windows installation, upgrades and software support.',
    image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1200&q=85',
    items: ['Laptop & Desktop Repair', 'Windows Installation', 'SSD & RAM Upgrade', 'Display / Keyboard Replacement', 'Software Support']
  },
  {
    icon: '🌍',
    title: 'Website Development',
    description: 'Professional business websites, online stores and custom business management systems.',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=85',
    items: ['Business & Portfolio Websites', 'E-commerce Website Creation', 'Online Store & Payment Integration', 'Attendance Management Systems', 'Payroll Management Systems', 'Inventory & Stock Management Systems', 'Billing / POS Solutions', 'Domain, Hosting & Website Maintenance']
  },
  {
    icon: '🌐',
    title: 'Online & Land Documentation Services',
    description: 'Online application assistance and support with selected land and property documentation.',
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=85',
    items: ['PAN Application Assistance', 'PF & UAN Assistance', 'Online Form Filling', 'Khata Application / Transfer Assistance', 'Land & Property Document Assistance', 'Sale Agreement Documentation Assistance', 'Rental Agreement Assistance', 'Police Verification Forms']
  },
  {
    icon: '📹',
    title: 'CCTV & Security Solutions',
    description: 'CCTV installation, troubleshooting and maintenance for homes and businesses.',
    image: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=1200&q=85',
    items: ['CCTV Camera Installation', 'CCTV Troubleshooting', 'CCTV Maintenance']
  },
  {
    icon: '🏠',
    title: 'Home Appliance Services',
    description: 'Washing machine and refrigerator service through our service technicians.',
    image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=1200&q=85',
    items: ['Washing Machine Service', 'Refrigerator Service', 'Installation & Maintenance']
  },
  {
    icon: '📝',
    title: 'Documentation, Writing & Editing',
    description: 'Document preparation, typing, editing and formatting support in Kannada and English.',
    image: 'https://images.unsplash.com/photo-1455390582262-044c42ec5e5?auto=format&fit=crop&w=1200&q=85',
    items: ['Kannada & English Typing', 'Document Writing & Editing', 'Application & Letter Drafting', 'Resume / CV Creation', 'PDF Editing & Formatting', 'Document Formatting & Conversion', 'Scanning & Digital Document Preparation']
  }
]

function App() {
 const [session, setSession] = useState(null)
const [authOpen, setAuthOpen] = useState(false)
const [authMode, setAuthMode] = useState('login')
const [authName, setAuthName] = useState('')
const [authEmail, setAuthEmail] = useState('')
const [authPassword, setAuthPassword] = useState('')
const [authMessage, setAuthMessage] = useState('')
const [myRequests, setMyRequests] = useState([])
const [loadingRequests, setLoadingRequests] = useState(false)
const [profileRole, setProfileRole] = useState('customer')
const [activeSlide, setActiveSlide] = useState(0)


 const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
useEffect(() => {
  const timer = window.setInterval(() => {
    setActiveSlide((current) => (current + 1) % services.length)
  }, 5500)
  return () => window.clearInterval(timer)
}, [])
useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    setSession(data.session)
  })

  const { data } = supabase.auth.onAuthStateChange(
    (_event, currentSession) => {
      setSession(currentSession)
    }
  )

  return () => data.subscription.unsubscribe()
}, [])

const handleAuth = async (e) => {
  e.preventDefault()
  setAuthMessage('Please wait...')

  if (authMode === 'signup') {
    const { data, error } = await supabase.auth.signUp({
      email: authEmail,
      password: authPassword,
      options: {
        data: { full_name: authName }
      }
    })

    if (error) {
      setAuthMessage(error.message)
    } else if (data.session) {
      setAuthMessage('Account created successfully. You are now logged in.')
      setAuthOpen(false)
    } else {
      setAuthMessage('Account created. If login is not available yet, check that Confirm email is OFF in Supabase Authentication settings.')
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password: authPassword
    })

    if (error) {
      setAuthMessage(error.message)
    } else {
      setAuthMessage('Login successful!')
      setAuthOpen(false)
    }
  }
}

const handleLogout = async () => {
  await supabase.auth.signOut()
  setAuthMessage('Logged out successfully.')
}
const loadDashboard = async () => {
  if (!session) {
    setMyRequests([])
    setProfileRole('customer')
    return
  }

  setLoadingRequests(true)

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle()

  if (profileError) {
    console.error('Profile role lookup error:', profileError)
    setProfileRole('customer')
    setMyRequests([])
    setLoadingRequests(false)
    return
  }

  const role = profile?.role === 'admin' ? 'admin' : 'customer'
  setProfileRole(role)

  let requestQuery = supabase
    .from('service_requests')
    .select('id, user_id, customer_name, mobile_number, service_type, description, status, created_at')
    .order('created_at', { ascending: false })

  if (role !== 'admin') {
    requestQuery = requestQuery.eq('user_id', session.user.id)
  }

  const { data, error } = await requestQuery

  if (error) {
    console.error('Booking fetch error:', error)
    setMyRequests([])
  } else {
    setMyRequests(data || [])
  }

  setLoadingRequests(false)
}

useEffect(() => {
  loadDashboard()
}, [session])

const updateBookingStatus = async (requestId, nextStatus) => {
  if (profileRole !== 'admin') return
  const { error } = await supabase
    .from('service_requests')
    .update({ status: nextStatus })
    .eq('id', requestId)

  if (error) {
    alert('Could not update booking status. Check the admin permissions.')
    console.error('Status update error:', error)
    return
  }

  setMyRequests((current) =>
    current.map((request) =>
      request.id === requestId ? { ...request, status: nextStatus } : request
    )
  )
}
const submitEnquiry = async (e) => {
  e.preventDefault()
  alert('Submit button clicked')

  const form = e.currentTarget

  const { data: { session: currentSession } } =
    await supabase.auth.getSession()

  const data = new FormData(form)

  const name = data.get('name')
  const phone = data.get('phone')
  const service = data.get('service')
  const details = data.get('details')

  const message =
    `New Customer Enquiry\n` +
    `Name: ${name}\n` +
    `Mobile: ${phone}\n` +
    `Service: ${service}\n` +
    `Details: ${details}`

  const whatsappTab = window.open('about:blank', '_blank')

  const { error } = await supabase
    .from('service_requests')
    .insert({
      user_id: currentSession?.user?.id ?? null,
      customer_name: name,
      mobile_number: phone,
      service_type: service,
      description: details,
      status: 'Pending'
    })

  if (error) {
    if (whatsappTab) whatsappTab.close()
    alert('Booking Error: ' + error.message)
    console.error('Booking Error:', error)
    return
  }

  alert('Your enquiry has been submitted successfully!')

  form.reset()

  if (whatsappTab) {
    whatsappTab.location.href =
      `https://wa.me/917022584274?text=${encodeURIComponent(message)}`
  }
}


  return (
    <>
      <header className="navbar">
        <a className="logo" href="#home">
  <img
    src="/hc-techworld-logo.png"
    alt="HC TECHWORLD SOLUTIONS"
  />
</a>

        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        <nav className={mobileMenuOpen ? 'mobile-nav-open' : ''}>
          <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
          <a href="#services" onClick={() => setMobileMenuOpen(false)}>Services</a>
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
          <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
          <a href="#contact" onClick={() => setMobileMenuOpen(false)}>Contact</a>
        </nav>

        <a className="nav-button" href="#enquiry">Book a Service</a>

{session ? (
  <button className="customer-login-btn" onClick={handleLogout}>Logout</button>
) : (
  <button className="customer-login-btn" onClick={() => {
    setAuthOpen(true)
    setAuthMessage('')
  }}>
    Customer Login
  </button>
)}
      </header>
{authOpen && !session && (
  <section className="auth-panel">
    <h2>
      {authMode === 'login' ? 'Customer Login' : 'Customer Registration'}
    </h2>

    <form onSubmit={handleAuth}>
      {authMode === 'signup' && (
        <input
          type="text"
          placeholder="Full Name"
          value={authName}
          onChange={(e) => setAuthName(e.target.value)}
          required
        />
      )}

      <input
        type="email"
        placeholder="Email Address"
        value={authEmail}
        onChange={(e) => setAuthEmail(e.target.value)}
        required
      />

      <input
        type="password"
        placeholder="Password (minimum 6 characters)"
        value={authPassword}
        onChange={(e) => setAuthPassword(e.target.value)}
        minLength={6}
        required
      />

      <button type="submit">
        {authMode === 'login' ? 'Login' : 'Register'}
      </button>
    </form>

    <p>{authMessage}</p>

    <button onClick={() => {
      setAuthMode(authMode === 'login' ? 'signup' : 'login')
      setAuthMessage('')
    }}>
      {authMode === 'login'
        ? 'Create New Account'
        : 'Already have an account? Login'}
    </button>
  </section>
)}
  {session && (
  <section className="dashboard" id="dashboard">
    <div className="dashboard-heading">
      <div>
        <span className="eyebrow">{profileRole === 'admin' ? 'ADMIN CONTROL PANEL' : 'CUSTOMER AREA'}</span>
        <h2>{profileRole === 'admin' ? 'All Customer Bookings' : 'My Service Bookings'}</h2>
        <p>{profileRole === 'admin' ? 'Review customer requests and update their service status.' : 'View the status and details of your service requests.'}</p>
      </div>
      <span className="dashboard-count">{myRequests.length} {myRequests.length === 1 ? 'Booking' : 'Bookings'}</span>
    </div>

    {loadingRequests ? (
      <p>Loading bookings...</p>
    ) : myRequests.length === 0 ? (
      <p>{profileRole === 'admin' ? 'No customer bookings found.' : 'You have not submitted any service requests yet.'}</p>
    ) : (
      <div className="booking-list">
        {myRequests.map((request) => (
          <div className="booking-card" key={request.id}>
            <h3>{request.service_type}</h3>
            {profileRole === 'admin' && (
              <>
                <p><strong>Customer:</strong> {request.customer_name}</p>
                <p><strong>Mobile:</strong> {request.mobile_number || 'Not provided'}</p>
              </>
            )}
            <p><strong>Request ID:</strong> {request.id}</p>
            <p><strong>Description:</strong> {request.description}</p>
            <p><strong>Date:</strong> {new Date(request.created_at).toLocaleString()}</p>
            {profileRole === 'admin' ? (
              <label className="booking-status-control">
                Booking Status
                <select
                  value={request.status || 'Pending'}
                  onChange={(e) => updateBookingStatus(request.id, e.target.value)}
                >
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                  <option>Cancelled</option>
                </select>
              </label>
            ) : (
              <p><strong>Status:</strong> <span className="booking-status">{request.status || 'Pending'}</span></p>
            )}
          </div>
        ))}
      </div>
    )}
  </section>
)}
  
      <main>
        <section className="hero hero-slider" id="home" aria-label="Featured services">
          <div className="hero-slider-inner">
            <div className="hero-content" key={activeSlide}>
              <span className="eyebrow">HC TECHWORLD SOLUTIONS</span>
              <h1>{services[activeSlide].title}<span> Made Simple.</span></h1>
              <p>{services[activeSlide].description}</p>
              <div className="hero-buttons">
                <a className="btn primary-btn" href="#enquiry">Enquire Now →</a>
                <a className="btn outline-btn" href="#services">Explore All Services</a>
              </div>
              <div className="hero-trust">
                <span>✓ Friendly Support</span>
                <span>✓ Reliable Solutions</span>
                <span>✓ Multiple Services</span>
              </div>
            </div>
            <div className="hero-image hero-slide-image" key={`image-${activeSlide}`}>
              <img src={services[activeSlide].image} alt={services[activeSlide].title} />
              <div className="image-label">
                <strong>{services[activeSlide].title}</strong>
                <span>{activeSlide + 1} / {services.length} services</span>
              </div>
            </div>
          </div>
          <button className="slider-arrow slider-prev" type="button" aria-label="Previous service" onClick={() => setActiveSlide((activeSlide - 1 + services.length) % services.length)}>‹</button>
          <button className="slider-arrow slider-next" type="button" aria-label="Next service" onClick={() => setActiveSlide((activeSlide + 1) % services.length)}>›</button>
          <div className="slider-dots" aria-label="Choose a service slide">
            {services.map((service, index) => (
              <button key={service.title} type="button" className={index === activeSlide ? 'active' : ''} aria-label={`Show ${service.title}`} onClick={() => setActiveSlide(index)} />
            ))}
          </div>
        </section>

        <section className="service-intro" id="services">
          <div className="section-heading">
            <span className="eyebrow">WHAT WE DO</span>
            <h2>Our Professional Services</h2>
            <p>Everything you need for technology and digital assistance.</p>
          </div>

          <div className="service-grid">
            {services.map((service) => (
              <article className="service-card" key={service.title}>
                <div className="service-icon">
  {service.icon}
</div>
                <div className="service-content">
                  <h3>{service.title}</h3>
                  <ul>
                    {service.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <a href="#enquiry" className="service-link">Enquire Now →</a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="why-us">
          <div className="section-heading">
            <span className="eyebrow">WHY HC TECHWORLD</span>
            <h2>Support You Can Count On</h2>
            <p>We focus on practical solutions and a better customer experience.</p>
          </div>

          <div className="why-grid">
            <div className="why-card">
              <span>🛠️</span>
              <h3>Reliable Support</h3>
              <p>Helpful technical assistance for your everyday needs.</p>
            </div>
            <div className="why-card">
              <span>⚡</span>
              <h3>Quick Assistance</h3>
              <p>Clear communication and timely service updates.</p>
            </div>
            <div className="why-card">
              <span>💡</span>
              <h3>Practical Solutions</h3>
              <p>Solutions based on your device and requirements.</p>
            </div>
            <div className="why-card">
              <span>🤝</span>
              <h3>Customer First</h3>
              <p>Friendly service with transparent communication.</p>
            </div>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-heading">
            <span className="eyebrow">SIMPLE PROCESS</span>
            <h2>How Our Service Works</h2>
            <p>Getting assistance is simple and convenient.</p>
          </div>

          <div className="steps-grid">
            <div className="step">
              <span>01</span>
              <h3>Send Your Request</h3>
              <p>Tell us about your device or service requirement.</p>
            </div>
            <div className="step">
              <span>02</span>
              <h3>We Contact You</h3>
              <p>We discuss your requirement and the next steps.</p>
            </div>
            <div className="step">
              <span>03</span>
              <h3>Service & Support</h3>
              <p>We help you with the agreed service.</p>
            </div>
          </div>
        </section>

        <section className="amc-section">
          <div>
            <span className="eyebrow">FOR BUSINESSES</span>
            <h2>Business IT Support & AMC</h2>
            <p>
              Looking for dependable computer maintenance and IT support
              for your office? Contact us to discuss an Annual Maintenance
              Contract for your business.
            </p>
            <a className="btn orange-btn" href="#enquiry">Request AMC Enquiry →</a>
          </div>
          <div className="amc-visual">🏢</div>
        </section>

        <section className="about" id="about">
          <span className="eyebrow">ABOUT OUR BUSINESS</span>
          <h2>Welcome to HC TECHWORLD SOLUTIONS</h2>
          <p>
            We provide laptop and desktop support, online documentation, printing,
            website development, CCTV solutions and home appliance service
            coordination through our technicians. Our goal is to make everyday
            technology and service needs simpler for individuals and businesses.
          </p>
        </section>


<section className="faq-section">
  <div className="section-heading">
    <span className="eyebrow">NEED HELP?</span>
    <h2>Frequently Asked Questions</h2>
    <p>Quick answers to common customer questions.</p>
  </div>

  <div className="faq-list">
    <details>
      <summary>Do you provide laptop and desktop repair?</summary>
      <p>Yes. We provide laptop and desktop troubleshooting, software support and selected hardware replacement services.</p>
    </details>

    <details>
      <summary>Do you provide Windows installation?</summary>
      <p>Yes. We provide Windows installation and software setup assistance.</p>
    </details>

    <details>
      <summary>Can I upgrade my laptop RAM or SSD?</summary>
      <p>Yes. We provide RAM and SSD upgrade assistance, subject to device compatibility.</p>
    </details>

    <details>
      <summary>Do you provide onsite support for companies?</summary>
      <p>Please contact us to discuss onsite IT support and AMC requirements.</p>
    </details>

    <details>
      <summary>How can I book a service?</summary>
      <p>Submit the enquiry form on our website or contact us by phone.</p>
    </details>

    <details>
      <summary>Do you provide washing machine and refrigerator service?</summary>
      <p>Yes. Service and maintenance assistance is available through our service technicians. Share your appliance model and issue in the enquiry form.</p>
    </details>

    <details>
      <summary>Do you provide CCTV installation and maintenance?</summary>
      <p>Yes. We coordinate CCTV camera installation, troubleshooting and maintenance for homes and businesses.</p>
    </details>

    <details>
      <summary>Do you provide website design and development?</summary>
      <p>Yes. We create business and e-commerce websites, and can develop custom attendance, payroll, inventory and billing systems based on requirements.</p>
    </details>

    <details>
      <summary>Do you provide business IT support and AMC?</summary>
      <p>Yes. We offer laptop and desktop maintenance, troubleshooting and onsite support based on the agreed AMC scope.</p>
    </details>

    <details>
      <summary>Do you repair laptop motherboards?</summary>
      <p>We provide selected hardware replacement and upgrade assistance. Motherboard-level and chip-level repairs are not offered.</p>
    </details>

    <details>
      <summary>Do you help with Khata and property agreements?</summary>
      <p>We assist with online applications and preparation support for selected Khata, sale agreement, rental agreement and land/property documentation. Government approvals, legal verification and registration are handled by the relevant authorities or qualified professionals.</p>
    </details>

    <details>
      <summary>Do you provide typing, writing and document editing?</summary>
      <p>Yes. We provide Kannada and English typing, letter and application drafting, resume creation, PDF editing, formatting and document conversion assistance.</p>
    </details>

    <details>
      <summary>Can I submit an enquiry without creating an account?</summary>
      <p>Yes. You can submit a service enquiry without logging in. Customer login is optional and lets registered customers view their service bookings.</p>
    </details>
  </div>
</section>

        <section className="enquiry" id="enquiry">
          <div className="section-heading">
            <span className="eyebrow">WE ARE HERE TO HELP</span>
            <h2>Request a Service</h2>
            <p>Share your requirement. We will contact you soon.</p>
          </div>

          <form onSubmit={submitEnquiry}>
            <input name="name" type="text" placeholder="Your Name" required />
            <input
              name="phone"
              type="tel"
              placeholder="10-digit Mobile Number"
              pattern="[0-9]{10}"
              title="Enter a valid 10-digit mobile number"
              required
            />
            <select name="service" required defaultValue="">
              <option value="" disabled>Select a Service</option>
              <option>Laptop & Desktop Services</option>
              <option>Website Development</option>
              <option>Online & Land Documentation Services</option>
              <option>Khata Application / Transfer Assistance</option>
              <option>Sale Agreement Assistance</option>
              <option>Rental Agreement Assistance</option>
              <option>Land & Property Document Assistance</option>
              <option>PAN / PF / UAN Assistance</option>
              <option>Police Verification Forms</option>
              <option>CCTV & Security Solutions</option>
              <option>Home Appliance Services</option>
              <option>Documentation, Writing & Editing</option>
              <option>Kannada & English Typing</option>
              <option>Resume / CV Creation</option>
              <option>PDF Editing & Formatting</option>
              <option>Business AMC / IT Support</option>
              <option>Other Services</option>
            </select>
            <textarea
              name="details"
              placeholder="Describe your requirement"
              rows="4"
              required
            />
            <button type="submit">Submit Enquiry →</button>
          </form>
        </section>
      </main>

      <footer id="contact">
        <div className="footer-content">
          <div>
            <h2>HC <span>TECHWORLD</span></h2>
            <p>Smart Technology. Reliable Solutions.</p>
          </div>
          <div>
            <h3>Contact Us</h3>
            <p>829, 12th Cross, Weavers Colony,</p>
            <p>BG Road, Bangalore - 560083</p>
            <p>Phone: 7022584274</p>
          </div>
          <div>
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#services">Services</a>
            <a href="#about">About</a>
            <a href="#enquiry">Book a Service</a>
          </div>
        </div>

        <div className="footer-bottom">
          © 2026 HC TECHWORLD SOLUTIONS. All Rights Reserved.
          <div className="contact-buttons">
            <a href="tel:+917022584274">Call Now</a>
            <a
              href="https://wa.me/917022584274"
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </footer>
    </>
  )
}

export default App
