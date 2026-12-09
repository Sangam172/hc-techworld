
import './App.css'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
const services = [
  {
    icon: '💻',
    title: 'Laptop & Desktop',
    image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=700&q=85',
    items: ['Laptop Repair', 'Windows Installation', 'SSD & RAM Upgrade', 'Display / Keyboard Replacement', 'Software Support']
  },
  {
    icon: '🌐',
    title: 'Online Services',
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=700&q=85',
    items: ['PAN Application Assistance', 'PF & UAN Assistance', 'Online Form Filling', 'Police Verification Forms', 'Online Applications']
  },
  {
    icon: '🖨️',
    title: 'Printing & Documentation',
    image: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=700&q=85',
    items: ['Xerox & Photocopy', 'Colour Printing', 'Scanning', 'Resume Creation', 'Kannada & English Typing']
  },

  {
    icon: '🏠',
    title: 'Home Appliance Services',
    image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=700&q=85',
    items: ['Washing Machine Service', 'Refrigerator Service', 'Installation & Maintenance']
  },
  {
    icon: '📹',
    title: 'CCTV & Security Solutions',
    image: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=700&q=85',
    items: ['CCTV Camera Installation', 'CCTV Troubleshooting', 'CCTV Maintenance']
  },

  {
    icon: '🌍',
    title: 'Website Development',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=700&q=85',
    items: ['Business Websites', 'E-commerce Websites', 'Portfolio Websites', 'Domain & Hosting Setup', 'Website Maintenance']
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
    const { error } = await supabase.auth.signUp({
      email: authEmail,
      password: authPassword,
      options: {
        data: { full_name: authName }
      }
    })

    if (error) {
      setAuthMessage(error.message)
    } else {
      setAuthMessage('Registration successful! Please verify your email.')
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
const fetchMyRequests = async () => {
  if (!session) return

  setLoadingRequests(true)

  const { data, error } = await supabase
    .from('service_requests')
    .select('id, customer_name, service_type, description, status, created_at')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Booking fetch error:', error)
  } else {
    setMyRequests(data || [])
  }

  setLoadingRequests(false)
}
useEffect(() => {
  if (session) {
    fetchMyRequests()
  } else {
    setMyRequests([])
  }
}, [session])
const submitEnquiry = async (e) => {
  e.preventDefault()
  if (!session) {
    alert('Please login before booking a service.')
    setAuthOpen(true)
    return
  }
  const form = e.currentTarget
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
      user_id: session.user.id,
      customer_name: name,
      mobile_number: phone,
      service_type: service,
      description: details,
      status: 'Pending'
    })

  if (error) {
    if (whatsappTab) whatsappTab.close()
    alert('Enquiry could not be saved. Please try again.')
    console.error(error)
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

        <nav>
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>

        <a className="nav-button" href="#enquiry">Book a Service</a>

{session ? (
  <button onClick={handleLogout}>Logout</button>
) : (
  <button onClick={() => {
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
  <section className="dashboard">
    <h2>My Service Bookings</h2>
    <p>Welcome! View your service request details below.</p>

    {loadingRequests ? (
      <p>Loading your bookings...</p>
    ) : myRequests.length === 0 ? (
      <p>You have not submitted any service requests yet.</p>
    ) : (
      <div className="booking-list">
        {myRequests.map((request) => (
          <div className="booking-card" key={request.id}>
            <h3>{request.service_type}</h3>
            <p><strong>Request ID:</strong> {request.id}</p>
            <p><strong>Description:</strong> {request.description}</p>
            <p><strong>Status:</strong> {request.status}</p>
            <p>
              <strong>Date:</strong>{' '}
              {new Date(request.created_at).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    )}
  </section>
)}
  
      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">YOUR TRUSTED TECHNOLOGY PARTNER</span>

            <h1>
              Technology Made
              <span> Simple & Reliable.</span>
            </h1>

            <p>
              Laptop repair, desktop support, online services and
              professional website development — all under one roof.
            </p>

            <div className="hero-buttons">
              <a className="btn primary-btn" href="#services">Explore Services →</a>
              <a className="btn outline-btn" href="#enquiry">Book a Service</a>
            </div>

            <div className="hero-trust">
              <span>✓ Friendly Support</span>
              <span>✓ Reliable Solutions</span>
              <span>✓ Multiple Services</span>
            </div>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1000&q=90"
              alt="Technology professional working on equipment"
            />
            <div className="image-label">
              <strong>Smart Solutions</strong>
              <span>For your everyday technology needs</span>
            </div>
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
            We provide computer repair assistance, desktop support,
            digital documentation and website development services.
            Our goal is to make technology simpler and more accessible
            for individuals and businesses.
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
              <option>Laptop Repair</option>
              <option>Desktop Support</option>
              <option>Windows Installation</option>
              <option>SSD / RAM Upgrade</option>
              <option>PAN / PF / UAN Assistance</option>
              <option>Printing & Documentation</option>
              <option>Website Development</option>

<option>Website Development</option>
<option>Washing Machine Service</option>
<option>Refrigerator Service</option>
<option>Home Appliance Installation & Maintenance</option>
<option>CCTV Camera Installation</option>
<option>CCTV Troubleshooting</option>
<option>CCTV Maintenance</option>
<option>Business AMC / IT Support</option>
<option>Other Services</option>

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
