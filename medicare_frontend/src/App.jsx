import React, { useEffect, useState, useCallback } from 'react';
import { api } from './services/api';
import Navbar from './components/Navbar';
import DoctorCard from './components/DoctorCard';
import BookingModal from './components/BookingModal';
import PatientPortal from './components/PatientPortal';
import DoctorPortal from './components/DoctorPortal';
import AdminPortal from './components/AdminPortal';
import './App.css';

const DEFAULT_SPECIALTIES = [
    'Cardiology',
    'Dermatology',
    'Neurology',
    'Pediatrics',
    'Orthopedics',
    'Dentistry',
];

function App() {
    // Screen routing state
    const [screen, setScreenState] = useState(() => {
        const hash = window.location.hash.replace('#/', '').replace('#', '');
        return ['home', 'find', 'how', 'login', 'register', 'dashboard'].includes(hash) ? hash : 'home';
    });

    const setScreen = (newScreen) => {
        setScreenState(newScreen);
        window.location.hash = `#/${newScreen}`;
    };

    // Listen for hash changes
    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash.replace('#/', '').replace('#', '');
            if (['home', 'find', 'how', 'login', 'register', 'dashboard'].includes(hash)) {
                setScreenState(hash);
            }
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    // Current user state
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('medicare_user') || 'null');
        } catch {
            return null;
        }
    });

    // Discovery state
    const [doctors, setDoctors] = useState([]);
    const [doctorError, setDoctorError] = useState('');
    const [loadingDoctors, setLoadingDoctors] = useState(false);
    const [query, setQuery] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('All');

    // UI feedback
    const [notice, setNotice] = useState('');

    // Booking modal state
    const [bookingDoctor, setBookingDoctor] = useState(null);

    // Fetch doctors
    const fetchDoctors = useCallback((searchQuery) => {
        setLoadingDoctors(true);
        setDoctorError('');
        const endpoint = searchQuery ? `/doctors?q=${encodeURIComponent(searchQuery)}` : '/doctors';
        api.get(endpoint)
            .then((data) => {
                setDoctors(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                setDoctors([]);
                setDoctorError(err.message || 'Failed to load doctors list.');
            })
            .finally(() => {
                setLoadingDoctors(false);
            });
    }, []);

    useEffect(() => {
        fetchDoctors(query);
    }, [query, fetchDoctors]);

    // Handle session expiry from api interceptor
    useEffect(() => {
        const handleUnauthorized = () => {
            setUser(null);
            setScreen('login');
            setNotice('Session expired. Please sign in again.');
        };
        window.addEventListener('medicare:unauthorized', handleUnauthorized);
        return () => window.removeEventListener('medicare:unauthorized', handleUnauthorized);
    }, []);

    // Route guard for dashboard
    useEffect(() => {
        if (screen === 'dashboard' && !user) {
            setScreen('login');
            setNotice('Please sign in to access your portal.');
        }
    }, [screen, user]);

    const logOut = () => {
        localStorage.removeItem('medicare_token');
        localStorage.removeItem('medicare_user');
        setUser(null);
        setScreen('home');
        setNotice('You have been signed out safely.');
    };

    const signedIn = (data) => {
        localStorage.setItem('medicare_token', data.token);
        localStorage.setItem('medicare_user', JSON.stringify(data.user));
        setUser(data.user);
        setScreen('dashboard');
        setNotice(`Welcome back, ${data.user.name.split(' ')[0]}.`);
    };

    // Filter doctors by selected specialty on Find page
    const filteredDoctors = doctors.filter((d) => {
        if (selectedSpecialty === 'All') return true;
        return d.specialization?.toLowerCase() === selectedSpecialty.toLowerCase();
    });

    return (
        <div className="app-shell">
            <Navbar
                screen={screen}
                setScreen={setScreen}
                user={user}
                onLogout={logOut}
            />

            {notice && (
                <div className="toast">
                    {notice}
                    <button onClick={() => setNotice('')}>×</button>
                </div>
            )}

            {/* HOME SCREEN */}
            {screen === 'home' && (
                <Home
                    setScreen={setScreen}
                    setQuery={setQuery}
                    doctors={doctors}
                    loadingDoctors={loadingDoctors}
                    doctorError={doctorError}
                    onBook={(doc) => {
                        if (!user) {
                            setNotice('Please sign in as a patient to book an appointment.');
                            setScreen('login');
                            return;
                        }
                        setBookingDoctor(doc);
                    }}
                />
            )}

            {/* FIND DOCTORS SCREEN */}
            {screen === 'find' && (
                <Find
                    query={query}
                    setQuery={setQuery}
                    selectedSpecialty={selectedSpecialty}
                    setSelectedSpecialty={setSelectedSpecialty}
                    doctors={filteredDoctors}
                    loadingDoctors={loadingDoctors}
                    doctorError={doctorError}
                    onBook={(doc) => {
                        if (!user) {
                            setNotice('Please sign in as a patient to book an appointment.');
                            setScreen('login');
                            return;
                        }
                        setBookingDoctor(doc);
                    }}
                />
            )}

            {/* HOW IT WORKS SCREEN */}
            {screen === 'how' && <How />}

            {/* LOGIN & REGISTRATION SCREENS */}
            {screen === 'login' && (
                <Auth
                    mode="login"
                    onDone={signedIn}
                    setScreen={setScreen}
                />
            )}

            {screen === 'register' && (
                <Auth
                    mode="register"
                    onDone={() => {
                        setScreen('login');
                        setNotice('Account created successfully. Please sign in with your credentials.');
                    }}
                    setScreen={setScreen}
                />
            )}

            {/* ROLE-BASED DASHBOARD SCREENS */}
            {screen === 'dashboard' && user && (
                <>
                    {user.role === 'ADMIN' && (
                        <AdminPortal user={user} setScreen={setScreen} />
                    )}
                    {user.role === 'DOCTOR' && (
                        <DoctorPortal user={user} setScreen={setScreen} />
                    )}
                    {user.role === 'PATIENT' && (
                        <PatientPortal user={user} setScreen={setScreen} />
                    )}
                </>
            )}

            {/* BOOKING MODAL */}
            {bookingDoctor && (
                <BookingModal
                    doctor={bookingDoctor}
                    onClose={() => setBookingDoctor(null)}
                    onBooked={() => {
                        setBookingDoctor(null);
                        setNotice('Appointment request submitted successfully!');
                        setScreen('dashboard');
                    }}
                    user={user}
                    setScreen={setScreen}
                />
            )}

            <footer>
                <span>© 2026 MediCare Inc.</span>
                <span>Compassionate healthcare, closer to home.</span>
                <span>Privacy & Terms · Verified Providers · 24/7 Support</span>
            </footer>
        </div>
    );
}

function Home({ setScreen, setQuery, doctors, loadingDoctors, doctorError, onBook }) {
    const handleHeroSearch = (e) => {
        e.preventDefault();
        setScreen('find');
    };

    return (
        <main>
            <section className="hero">
                <div className="hero-copy">
                    <p className="eyebrow">HEALTHCARE, MADE HUMAN</p>
                    <h1>
                        Feel better.
                        <br />
                        <em>Start here.</em>
                    </h1>

                    <p className="lead">
                        Find trusted doctors, check real availability, book visits, and manage your health records — in one seamless place.
                    </p>

                    <form className="search" onSubmit={handleHeroSearch}>
                        <span>⌕</span>
                        <input
                            placeholder="Search doctor name, specialty, or city..."
                            onChange={(e) => setQuery(e.target.value)}
                        />
                        <button className="btn" type="submit">
                            Find Care
                        </button>
                    </form>

                    <div className="trust">
                        <div className="faces">● ● ● ●</div>
                        <span>
                            <b>Verified</b> clinical specialists available this week
                        </span>
                    </div>
                </div>

                <div className="hero-art">
                    <div className="orb orb-one" />
                    <div className="orb orb-two" />

                    <div className="care-card">
                        <div className="avatar large">AR</div>
                        <div>
                            <b>Dr. Ananya Rao</b>
                            <p>Cardiologist · Available this week</p>
                            <div className="line" />
                        </div>
                        <span className="live">●</span>
                    </div>

                    <div className="calendar-card">
                        <p>EASY APPOINTMENTS</p>
                        <b>Care, on your schedule.</b>
                        <span>Choose a verified time slot that fits your day →</span>
                    </div>
                </div>
            </section>

            <section className="strip">
                <div>
                    <b>Verified</b>
                    <span>Medical specialists</span>
                </div>
                <div>
                    <b>100%</b>
                    <span>Direct online booking</span>
                </div>
                <div>
                    <b>Secure</b>
                    <span>Clinical records & history</span>
                </div>
                <div>
                    <b>Role-Based</b>
                    <span>Patient & doctor portals</span>
                </div>
            </section>

            <section className="section">
                <div className="section-head">
                    <div>
                        <p className="eyebrow">FIND THE RIGHT CARE</p>
                        <h2>Specialists for every part of your health.</h2>
                    </div>

                    <button className="text-btn" onClick={() => setScreen('find')}>
                        Explore all doctors →
                    </button>
                </div>

                <div className="specialties">
                    {DEFAULT_SPECIALTIES.map((s, i) => (
                        <button
                            key={s}
                            onClick={() => {
                                setQuery(s);
                                setScreen('find');
                            }}
                        >
                            <i>{['♡', '☼', '◌', '✦', '◈', '⌁'][i]}</i>
                            <b>{s}</b>
                            <span>Find specialists →</span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="section featured">
                <div className="section-head">
                    <div>
                        <p className="eyebrow">FEATURED CLINICIANS</p>
                        <h2>Meet our verified doctors.</h2>
                    </div>
                </div>

                <div className="doctor-list">
                    {loadingDoctors && (
                        <div style={{ padding: '20px', color: '#68827c', textAlign: 'center' }}>
                            Loading medical specialists...
                        </div>
                    )}

                    {doctorError && (
                        <div className="error">
                            Unable to load doctors: {doctorError}
                        </div>
                    )}

                    {!loadingDoctors && !doctorError && doctors.length === 0 && (
                        <div className="empty">
                            <h3>No active doctors currently listed.</h3>
                        </div>
                    )}

                    {doctors.slice(0, 4).map((d) => (
                        <DoctorCard key={d.id} doctor={d} onBook={onBook} />
                    ))}
                </div>
            </section>
        </main>
    );
}

function Find({
    query,
    setQuery,
    selectedSpecialty,
    setSelectedSpecialty,
    doctors,
    loadingDoctors,
    doctorError,
    onBook,
}) {
    return (
        <main className="page">
            <p className="eyebrow">DISCOVER CARE</p>
            <h1 className="page-title">
                Find a doctor who <em>understands you.</em>
            </h1>

            <div className="filter">
                <span>⌕</span>
                <input
                    value={query}
                    placeholder="Search by doctor name, specialty, or clinic location..."
                    onChange={(e) => setQuery(e.target.value)}
                />

                <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                >
                    <option value="All">All Specialties</option>
                    {DEFAULT_SPECIALTIES.map((x) => (
                        <option key={x} value={x}>
                            {x}
                        </option>
                    ))}
                </select>
            </div>

            <p className="result-label">
                {doctors.length} verified care specialists found
            </p>

            <div className="doctor-list">
                {loadingDoctors && (
                    <div style={{ padding: '25px', textAlign: 'center', color: '#66807b' }}>
                        Searching specialists...
                    </div>
                )}

                {doctorError && (
                    <div className="error">
                        Unable to load doctors: {doctorError}
                    </div>
                )}

                {!loadingDoctors && !doctorError && doctors.length === 0 && (
                    <div className="empty">
                        <h3>No doctors match your criteria.</h3>
                        <p>Try clearing your search query or selecting a different medical specialty.</p>
                    </div>
                )}

                {doctors.map((d) => (
                    <DoctorCard key={d.id} doctor={d} onBook={onBook} />
                ))}
            </div>
        </main>
    );
}

function Auth({ mode, onDone, setScreen }) {
    const [form, setForm] = useState({
        role: 'PATIENT',
        name: '',
        email: '',
        password: '',
        confirm: '',
        phone: '',
        gender: 'MALE',
        dateOfBirth: '',
        specialization: 'General Physician',
        qualification: '',
        experience: 0,
    });

    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (mode === 'register') {
            if (form.password !== form.confirm) {
                setError('Passwords do not match.');
                return;
            }
            if (form.password.length < 8) {
                setError('Password must be at least 8 characters long.');
                return;
            }
        }

        setSubmitting(true);

        try {
            if (mode === 'login') {
                const response = await api.post('/auth/login', {
                    email: form.email,
                    password: form.password,
                });
                onDone(response);
            } else {
                const payload = {
                    name: form.name,
                    email: form.email,
                    password: form.password,
                    phone: form.phone,
                    role: form.role,
                    ...(form.role === 'PATIENT'
                        ? {
                              gender: form.gender,
                              dateOfBirth: form.dateOfBirth || null,
                          }
                        : {
                              specialization: form.specialization || 'General Physician',
                              qualification: form.qualification || 'MBBS',
                              experience: form.experience ? parseInt(form.experience, 10) : 0,
                          }),
                };

                await api.post('/auth/register', payload);
                onDone();
            }
        } catch (err) {
            setError(err.message || 'Authentication failed. Please check your credentials.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="auth">
            <div className="auth-art">
                <p className="eyebrow">YOUR HEALTH, YOUR PORTAL</p>
                <h1>
                    Small steps.
                    <br />
                    <em>Real care.</em>
                </h1>
                <p>
                    Everything you need to schedule visits, manage medical records, and connect with healthcare professionals.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
                <p className="eyebrow">
                    {mode === 'login' ? 'WELCOME BACK' : 'CREATE YOUR ACCOUNT'}
                </p>

                <h2>
                    {mode === 'login' ? 'Sign in to MediCare' : 'Begin your care journey'}
                </h2>

                {error && <div className="error">{error}</div>}

                {mode === 'register' && (
                    <>
                        <label>Registering As</label>
                        <div className="role-toggle">
                            {['PATIENT', 'DOCTOR'].map((r) => (
                                <button
                                    type="button"
                                    key={r}
                                    className={form.role === r ? 'selected' : ''}
                                    onClick={() => setForm({ ...form, role: r })}
                                >
                                    {r === 'PATIENT' ? 'Patient' : 'Healthcare Provider / Doctor'}
                                </button>
                            ))}
                        </div>

                        <label>
                            Full Name
                            <input
                                required
                                placeholder="Your full name"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                            />
                        </label>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <label>
                                Phone Number
                                <input
                                    placeholder="e.g. 9876543210"
                                    value={form.phone}
                                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                />
                            </label>

                            {form.role === 'PATIENT' ? (
                                <label>
                                    Gender
                                    <select
                                        value={form.gender}
                                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                                    >
                                        <option value="MALE">Male</option>
                                        <option value="FEMALE">Female</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </label>
                            ) : (
                                <label>
                                    Specialization
                                    <select
                                        value={form.specialization}
                                        onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                                    >
                                        {DEFAULT_SPECIALTIES.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </label>
                            )}
                        </div>

                        {form.role === 'PATIENT' ? (
                            <label>
                                Date of Birth
                                <input
                                    type="date"
                                    value={form.dateOfBirth}
                                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                                />
                            </label>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '12px' }}>
                                <label>
                                    Qualifications
                                    <input
                                        placeholder="e.g. MBBS, MD"
                                        value={form.qualification}
                                        onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                                    />
                                </label>
                                <label>
                                    Experience (Yrs)
                                    <input
                                        type="number"
                                        min="0"
                                        value={form.experience}
                                        onChange={(e) => setForm({ ...form, experience: e.target.value })}
                                    />
                                </label>
                            </div>
                        )}
                    </>
                )}

                <label>
                    Email Address
                    <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Minimum 8 characters"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                </label>

                {mode === 'register' && (
                    <label>
                        Confirm Password
                        <input
                            type="password"
                            required
                            placeholder="Re-enter password"
                            value={form.confirm}
                            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                        />
                    </label>
                )}

                <button className="btn full" type="submit" disabled={submitting}>
                    {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                </button>

                <p className="switch">
                    {mode === 'login' ? 'New to MediCare?' : 'Already have an account?'}
                    {' '}
                    <button
                        type="button"
                        onClick={() => setScreen(mode === 'login' ? 'register' : 'login')}
                    >
                        {mode === 'login' ? 'Create an account' : 'Sign in here'}
                    </button>
                </p>
            </form>
        </main>
    );
}

function How() {
    return (
        <main className="page how">
            <p className="eyebrow">HOW MEDICARE WORKS</p>
            <h1>
                Healthcare access, in three <em>thoughtful steps.</em>
            </h1>

            <div className="steps">
                {[
                    [
                        '01',
                        'Find Your Doctor',
                        'Search through verified medical practitioners by specialty, credentials, and consultation fees.',
                    ],
                    [
                        '02',
                        'Select Live Slots',
                        'View the doctor’s real-time consultation schedule and choose a time slot that matches your routine.',
                    ],
                    [
                        '03',
                        'Consult & Receive Records',
                        'Attend your visit and access your prescriptions and clinical notes directly in your patient health portal.',
                    ],
                ].map((x) => (
                    <div key={x[0]}>
                        <b>{x[0]}</b>
                        <h2>{x[1]}</h2>
                        <p>{x[2]}</p>
                    </div>
                ))}
            </div>
        </main>
    );
}

export default App;
