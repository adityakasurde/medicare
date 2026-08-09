import { useEffect, useState } from 'react';
import { api } from './services/api';
import DoctorCard from './components/DoctorCard';
import StatusBadge from './components/StatusBadge';
import './App.css';

const specialties = [
    'Cardiology',
    'Dermatology',
    'Neurology',
    'Pediatrics',
    'Orthopedics',
    'Dentistry',
];

function App() {
    const [screen, setScreen] = useState('home');

    const [user, setUser] = useState(() =>
        JSON.parse(localStorage.getItem('medicare_user') || 'null')
    );

    const [doctors, setDoctors] = useState([]);
    const [doctorError, setDoctorError] = useState('');
    const [query, setQuery] = useState('');
    const [notice, setNotice] = useState('');
    const [booking, setBooking] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [pendingDoctors, setPendingDoctors] = useState([]);
    const [pendingError, setPendingError] = useState('');

    useEffect(() => {
        api
            .get(
                `/doctors${
                    query ? `?q=${encodeURIComponent(query)}` : ''
                }`
            )
            .then((data) => {
                setDoctors(data);
                setDoctorError('');
            })
            .catch((error) => {
                setDoctors([]);
                setDoctorError(error.message);
            });
    }, [query]);

    useEffect(() => {
        if (user?.role === 'PATIENT') {
            api
                .get('/appointments/patient')
                .then(setAppointments)
                .catch(() => {});
        }
    }, [user]);

    useEffect(() => {
        if (user?.role === 'ADMIN') {
            api
                .get('/admin/doctors/pending')
                .then((data) => {
                    setPendingDoctors(data);
                    setPendingError('');
                })
                .catch((error) => {
                    setPendingDoctors([]);
                    setPendingError(error.message);
                });
        } else {
            setPendingDoctors([]);
            setPendingError('');
        }
    }, [user]);

    const logOut = () => {
        localStorage.removeItem('medicare_token');
        localStorage.removeItem('medicare_user');

        setUser(null);
        setScreen('home');
        setNotice('You have been signed out safely.');
    };

    const signedIn = (data) => {
        localStorage.setItem('medicare_token', data.token);
        localStorage.setItem(
            'medicare_user',
            JSON.stringify(data.user)
        );

        setUser(data.user);
        setScreen('dashboard');
        setNotice(
            `Welcome back, ${data.user.name.split(' ')[0]}.`
        );
    };

    const refreshPendingDoctors = () => {
        api
            .get('/admin/doctors/pending')
            .then((data) => {
                setPendingDoctors(data);
                setPendingError('');
            })
            .catch((error) => {
                setPendingDoctors([]);
                setPendingError(error.message);
            });
    };

    const approveDoctor = async (doctorId) => {
        try {
            await api.put(`/admin/doctors/${doctorId}/approve`);
            setNotice('Doctor approved successfully.');
            refreshPendingDoctors();
        } catch (error) {
            setNotice(error.message);
        }
    };

    const rejectDoctor = async (doctorId) => {
        try {
            await api.put(`/admin/doctors/${doctorId}/reject`);
            setNotice('Doctor rejected successfully.');
            refreshPendingDoctors();
        } catch (error) {
            setNotice(error.message);
        }
    };

    const search = (e) => {
        e.preventDefault();
        setScreen('find');
    };

    return (
        <div className="app-shell">
            <header className="topbar">
                <button
                    className="brand"
                    onClick={() => setScreen('home')}
                >
                    <i>✚</i>

                    <span>
                        Medi<span>Care</span>
                    </span>
                </button>

                <nav>
                    <button onClick={() => setScreen('find')}>
                        Find doctors
                    </button>

                    <button onClick={() => setScreen('how')}>
                        How it works
                    </button>

                    {user ? (
                        <>
                            <button
                                className="profile"
                                onClick={() => setScreen('dashboard')}
                            >
                                {user.name
                                    .split(' ')
                                    .map((x) => x[0])
                                    .slice(0, 2)
                                    .join('')}
                            </button>

                            <button
                                className="text-btn"
                                onClick={logOut}
                            >
                                Sign out
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() => setScreen('login')}
                            >
                                Sign in
                            </button>

                            <button
                                className="btn small"
                                onClick={() => setScreen('register')}
                            >
                                Get started
                            </button>
                        </>
                    )}
                </nav>
            </header>

            {notice && (
                <div className="toast">
                    {notice}

                    <button onClick={() => setNotice('')}>
                        ×
                    </button>
                </div>
            )}

            {screen === 'home' && (
                <Home
                    setScreen={setScreen}
                    setQuery={setQuery}
                    onSearch={search}
                    doctors={doctors}
                    doctorError={doctorError}
                    onBook={setBooking}
                />
            )}

            {screen === 'find' && (
                <Find
                    query={query}
                    setQuery={setQuery}
                    doctors={doctors}
                    doctorError={doctorError}
                    onBook={setBooking}
                />
            )}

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
                        setNotice(
                            'Your account has been created. Please sign in.'
                        );
                    }}
                    setScreen={setScreen}
                />
            )}

            {screen === 'dashboard' && (
                <Dashboard
                    user={user}
                    appointments={appointments}
                    pendingDoctors={pendingDoctors}
                    pendingError={pendingError}
                    approveDoctor={approveDoctor}
                    rejectDoctor={rejectDoctor}
                    setScreen={setScreen}
                />
            )}

            {screen === 'how' && <How />}

            {booking && (
                <Booking
                    doctor={booking}
                    onClose={() => setBooking(null)}
                    onBooked={(a) => {
                        setAppointments((x) => [a, ...x]);
                        setBooking(null);
                        setNotice(
                            'Appointment request sent to your doctor.'
                        );
                    }}
                    user={user}
                    setScreen={setScreen}
                />
            )}

            <footer>
                <span>© 2026 MediCare</span>
                <span>Care that feels closer.</span>
                <span>Privacy · Terms · Support</span>
            </footer>
        </div>
    );
}

function Home({
    setScreen,
    setQuery,
    onSearch,
    doctors,
    doctorError,
    onBook,
}) {
    return (
        <main>
            <section className="hero">
                <div className="hero-copy">
                    <p className="eyebrow">
                        HEALTHCARE, MADE HUMAN
                    </p>

                    <h1>
                        Feel better.
                        <br />
                        <em>Start here.</em>
                    </h1>

                    <p className="lead">
                        Find trusted doctors, book appointments,
                        and take charge of your health — all in one
                        calm, caring place.
                    </p>

                    <form className="search" onSubmit={onSearch}>
                        <span>⌕</span>

                        <input
                            placeholder="Search doctor, specialty, or city"
                            onChange={(e) =>
                                setQuery(e.target.value)
                            }
                        />

                        <button className="btn">
                            Find care
                        </button>
                    </form>

                    <div className="trust">
                        <div className="faces">
                            ● ● ● ●
                        </div>

                        <span>
                            <b>25,000+</b> patients found care
                            this week
                        </span>
                    </div>
                </div>

                <div className="hero-art">
                    <div className="orb orb-one" />
                    <div className="orb orb-two" />

                    <div className="care-card">
                        <div className="avatar large">
                            AR
                        </div>

                        <div>
                            <b>Dr. Ananya Rao</b>

                            <p>
                                Cardiologist · Available today
                            </p>

                            <div className="line" />
                        </div>

                        <span className="live">●</span>
                    </div>

                    <div className="calendar-card">
                        <p>YOUR NEXT STEP</p>

                        <b>
                            Care, on your schedule.
                        </b>

                        <span>
                            Choose a time that works for you →
                        </span>
                    </div>
                </div>
            </section>

            <section className="strip">
                <div>
                    <b>150+</b>
                    <span>expert specialists</span>
                </div>

                <div>
                    <b>4.9 / 5</b>
                    <span>patient satisfaction</span>
                </div>

                <div>
                    <b>24/7</b>
                    <span>appointment access</span>
                </div>

                <div>
                    <b>100%</b>
                    <span>secure & private</span>
                </div>
            </section>

            <section className="section">
                <div className="section-head">
                    <div>
                        <p className="eyebrow">
                            FIND THE RIGHT CARE
                        </p>

                        <h2>
                            Specialists for every part of you.
                        </h2>
                    </div>

                    <button
                        className="text-btn"
                        onClick={() => setScreen('find')}
                    >
                        Explore all doctors →
                    </button>
                </div>

                <div className="specialties">
                    {specialties.map((s, i) => (
                        <button
                            key={s}
                            onClick={() => {
                                setQuery(s);
                                setScreen('find');
                            }}
                        >
                            <i>
                                {['♡', '☼', '◌', '✦', '◈', '⌁'][i]}
                            </i>

                            <b>{s}</b>

                            <span>
                                Find a doctor →
                            </span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="section featured">
                <div className="section-head">
                    <div>
                        <p className="eyebrow">
                            MEET OUR DOCTORS
                        </p>

                        <h2>
                            Good hands. Great listeners.
                        </h2>
                    </div>
                </div>

                <div className="doctor-list">
                    {doctorError && (
                        <div className="error">
                            Unable to load doctors: {doctorError}
                        </div>
                    )}

                    {doctors.slice(0, 3).map((d) => (
                        <DoctorCard
                            key={d.id}
                            doctor={d}
                            onBook={onBook}
                        />
                    ))}
                </div>
            </section>
        </main>
    );
}

function Find({
    query,
    setQuery,
    doctors,
    doctorError,
    onBook,
}) {
    return (
        <main className="page">
            <p className="eyebrow">
                DISCOVER CARE
            </p>

            <h1 className="page-title">
                Find a doctor who <em>gets you.</em>
            </h1>

            <div className="filter">
                <span>⌕</span>

                <input
                    value={query}
                    placeholder="Name, specialty, or location"
                    onChange={(e) =>
                        setQuery(e.target.value)
                    }
                />

                <select>
                    <option>All specialties</option>

                    {specialties.map((x) => (
                        <option key={x}>{x}</option>
                    ))}
                </select>
            </div>

            <p className="result-label">
                {doctors.length} care professionals available
            </p>

            <div className="doctor-list">
                {doctorError && (
                    <div className="error">
                        Unable to load doctors: {doctorError}
                    </div>
                )}

                {!doctorError && doctors.length === 0 && (
                    <div className="empty">
                        <h3>No doctors found.</h3>
                        <p>Try another specialty, doctor name, or location.</p>
                    </div>
                )}

                {doctors.map((d) => (
                    <DoctorCard
                        key={d.id}
                        doctor={d}
                        onBook={onBook}
                    />
                ))}
            </div>
        </main>
    );
}

function Auth({
    mode,
    onDone,
    setScreen,
}) {
    const [form, setForm] = useState({
        role: 'PATIENT',
    });

    const [error, setError] = useState('');

    const submit = async (e) => {
        e.preventDefault();

        try {
            if (mode === 'login') {
                onDone(
                    await api.post('/auth/login', form)
                );
            } else {
                if (form.password !== form.confirm) {
                    throw new Error(
                        'Passwords do not match.'
                    );
                }

                await api.post('/auth/register', form);

                onDone();
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <main className="auth">
            <div className="auth-art">
                <p className="eyebrow">
                    YOUR HEALTH, YOUR HOME
                </p>

                <h1>
                    Small steps.
                    <br />
                    <em>Real care.</em>
                </h1>

                <p>
                    Everything you need to manage your health,
                    held together in one thoughtful space.
                </p>
            </div>

            <form
                onSubmit={submit}
                className="auth-form"
            >
                <p className="eyebrow">
                    {mode === 'login'
                        ? 'WELCOME BACK'
                        : 'CREATE YOUR ACCOUNT'}
                </p>

                <h2>
                    {mode === 'login'
                        ? 'Sign in to MediCare'
                        : 'Start feeling more in control.'}
                </h2>

                {error && (
                    <div className="error">
                        {error}
                    </div>
                )}

                {mode === 'register' && (
                    <>
                        <label>
                            I am joining as
                        </label>

                        <div className="role-toggle">
                            {['PATIENT', 'DOCTOR'].map(
                                (r) => (
                                    <button
                                        type="button"
                                        className={
                                            form.role === r
                                                ? 'selected'
                                                : ''
                                        }
                                        onClick={() =>
                                            setForm({
                                                ...form,
                                                role: r,
                                            })
                                        }
                                        key={r}
                                    >
                                        {r.toLowerCase()}
                                    </button>
                                )
                            )}
                        </div>

                        <label>
                            Full name

                            <input
                                required
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        name: e.target.value,
                                    })
                                }
                            />
                        </label>

                        <label>
                            Phone number

                            <input
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        phone: e.target.value,
                                    })
                                }
                            />
                        </label>

                        {form.role === 'DOCTOR' && (
                            <label>
                                Specialization

                                <input
                                    placeholder="e.g. Cardiology"
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            specialization:
                                                e.target.value,
                                        })
                                    }
                                />
                            </label>
                        )}
                    </>
                )}

                <label>
                    Email address

                    <input
                        type="email"
                        required
                        onChange={(e) =>
                            setForm({
                                ...form,
                                email: e.target.value,
                            })
                        }
                    />
                </label>

                <label>
                    Password

                    <input
                        type="password"
                        required
                        minLength="8"
                        onChange={(e) =>
                            setForm({
                                ...form,
                                password: e.target.value,
                            })
                        }
                    />
                </label>

                {mode === 'register' && (
                    <label>
                        Confirm password

                        <input
                            type="password"
                            required
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    confirm: e.target.value,
                                })
                            }
                        />
                    </label>
                )}

                <button className="btn full">
                    {mode === 'login'
                        ? 'Sign in'
                        : 'Create account'}
                </button>

                <p className="switch">
                    {mode === 'login'
                        ? 'New to MediCare?'
                        : 'Already have an account?'}

                    {' '}

                    <button
                        type="button"
                        onClick={() =>
                            setScreen(
                                mode === 'login'
                                    ? 'register'
                                    : 'login'
                            )
                        }
                    >
                        {mode === 'login'
                            ? 'Create account'
                            : 'Sign in'}
                    </button>
                </p>
            </form>
        </main>
    );
}

function Dashboard({
    user,
    appointments,
    pendingDoctors,
    pendingError,
    approveDoctor,
    rejectDoctor,
    setScreen,
}) {
    if (user?.role === 'ADMIN') {
        return (
            <AdminDashboard
                user={user}
                pendingDoctors={pendingDoctors}
                pendingError={pendingError}
                approveDoctor={approveDoctor}
                rejectDoctor={rejectDoctor}
            />
        );
    }

    if (user?.role === 'DOCTOR') {
        return <DoctorDashboard user={user} setScreen={setScreen} />;
    }

    return (
        <PatientDashboard
            user={user}
            appointments={appointments}
            setScreen={setScreen}
        />
    );
}

function AdminDashboard({
    user,
    pendingDoctors,
    pendingError,
    approveDoctor,
    rejectDoctor,
}) {
    return (
        <main className="page dashboard">
            <div className="welcome">
                <div>
                    <p className="eyebrow">ADMIN DASHBOARD</p>

                    <h1>
                        Hello, <em>{user.name.split(' ')[0]}</em>
                    </h1>

                    <p>
                        Review doctor registrations and approve or
                        reject access.
                    </p>
                </div>
            </div>

            <section className="section appointment-section">
                <div className="section-head">
                    <h2>Pending doctor approvals</h2>
                </div>

                {pendingError ? (
                    <div className="error">
                        {pendingError}
                    </div>
                ) : pendingDoctors.length === 0 ? (
                    <div className="empty">
                        <h3>No pending doctor registrations.</h3>
                        <p>All new doctors are reviewed.</p>
                    </div>
                ) : (
                    <div className="appointments">
                        {pendingDoctors.map((doctor) => (
                            <div
                                className="appointment"
                                key={doctor.id}
                            >
                                <div>
                                    <b>{doctor.name}</b>
                                    <p>{doctor.specialization}</p>
                                    <p>
                                        {doctor.qualification} ·{' '}
                                        {doctor.experience} years
                                    </p>
                                    <p>{doctor.location}</p>
                                    <p>
                                        Registered:{' '}
                                        {new Date(
                                            doctor.registeredAt
                                        ).toLocaleDateString()}
                                    </p>
                                </div>

                                <div className="doctor-actions">
                                    <button
                                        className="btn small"
                                        onClick={() =>
                                            approveDoctor(
                                                doctor.id
                                            )
                                        }
                                    >
                                        Approve
                                    </button>

                                    <button
                                        className="btn small"
                                        onClick={() =>
                                            rejectDoctor(
                                                doctor.id
                                            )
                                        }
                                    >
                                        Reject
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

function DoctorDashboard({ user, setScreen }) {
    if (user.status === 'PENDING') {
        return (
            <main className="page dashboard">
                <div className="empty">
                    <h3>
                        Your account is waiting for admin
                        approval.
                    </h3>
                    <p>
                        Please wait until an administrator approves
                        your doctor account.
                    </p>
                </div>
            </main>
        );
    }

    if (user.status === 'REJECTED') {
        return (
            <main className="page dashboard">
                <div className="empty">
                    <h3>Your doctor account was rejected.</h3>
                    <p>
                        Contact support to learn more or submit a
                        new application.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="page dashboard">
            <div className="welcome">
                <div>
                    <p className="eyebrow">
                        DOCTOR DASHBOARD
                    </p>

                    <h1>
                        Hello, <em>{user.name.split(' ')[0]}</em>
                    </h1>

                    <p>
                        Your account is approved. You can now access
                        your doctor portal.
                    </p>
                </div>
            </div>

            <section className="section appointment-section">
                <div className="section-head">
                    <h2>Doctor tools</h2>
                </div>

                <div className="empty">
                    <p>
                        Doctor portal features are now available. Use
                        the admin panel to manage approvals and your
                        account.
                    </p>
                </div>
            </section>
        </main>
    );
}

function PatientDashboard({
    user,
    appointments,
    setScreen,
}) {
    const completed = appointments.filter(
        (a) => a.status === 'COMPLETED'
    ).length;

    return (
        <main className="page dashboard">
            <div className="welcome">
                <div>
                    <p className="eyebrow">
                        YOUR HEALTH DASHBOARD
                    </p>

                    <h1>
                        Good morning,{' '}
                        <em>
                            {user?.name?.split(' ')[0] ||
                                'there'}
                            .
                        </em>
                    </h1>

                    <p>
                        Here’s a gentle overview of your care.
                    </p>
                </div>

                <button
                    className="btn"
                    onClick={() => setScreen('find')}
                >
                    Book an appointment
                </button>
            </div>

            <div className="stats">
                <div>
                    <span>Upcoming</span>

                    <b>
                        {
                            appointments.filter((a) =>
                                ['PENDING', 'APPROVED'].includes(
                                    a.status
                                )
                            ).length
                        }
                    </b>

                    <i>↗</i>
                </div>

                <div>
                    <span>All appointments</span>
                    <b>{appointments.length}</b>
                    <i>◌</i>
                </div>

                <div>
                    <span>Completed</span>
                    <b>{completed}</b>
                    <i>✓</i>
                </div>
            </div>

            <section className="section appointment-section">
                <div className="section-head">
                    <h2>Your appointments</h2>

                    <button
                        className="text-btn"
                        onClick={() => setScreen('find')}
                    >
                        Find a doctor →
                    </button>
                </div>

                {appointments.length ? (
                    <div className="appointments">
                        {appointments.map((a) => (
                            <div
                                className="appointment"
                                key={a.id}
                            >
                                <div className="date-chip">
                                    <b>
                                        {String(a.date).slice(
                                            -2
                                        )}
                                    </b>

                                    <span>
                                        {String(a.date).slice(
                                            5,
                                            7
                                        )}
                                    </span>
                                </div>

                                <div>
                                    <b>{a.doctor}</b>

                                    <p>
                                        {a.specialization} ·{' '}
                                        {a.time}
                                    </p>
                                </div>

                                <StatusBadge
                                    status={a.status}
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="empty">
                        <span>♡</span>

                        <h3>
                            Your care story starts here.
                        </h3>

                        <p>
                            No appointments yet. Find a doctor
                            you trust and book a time that works.
                        </p>

                        <button
                            className="btn"
                            onClick={() => setScreen('find')}
                        >
                            Find doctors
                        </button>
                    </div>
                )}
            </section>
        </main>
    );
}

function Booking({
    doctor,
    onClose,
    onBooked,
    user,
    setScreen,
}) {
    const [date, setDate] = useState('');
    const [time, setTime] = useState('10:00');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    const book = async (e) => {
        e.preventDefault();

        if (!user) {
            onClose();
            setScreen('login');
            return;
        }

        try {
            onBooked(
                await api.post('/appointments', {
                    doctorId: doctor.id,
                    appointmentDate: date,
                    appointmentTime: time,
                    reason,
                })
            );
        } catch (x) {
            setError(x.message);
        }
    };

    return (
        <div className="modal-backdrop">
            <form
                className="modal"
                onSubmit={book}
            >
                <button
                    type="button"
                    className="close"
                    onClick={onClose}
                >
                    ×
                </button>

                <p className="eyebrow">
                    BOOK A VISIT
                </p>

                <h2>{doctor.name}</h2>

                <p>
                    {doctor.specialization} · ₹
                    {doctor.consultationFee || 500}
                </p>

                {error && (
                    <div className="error">
                        {error}
                    </div>
                )}

                <label>
                    Select a date

                    <input
                        type="date"
                        required
                        min={
                            new Date()
                                .toISOString()
                                .slice(0, 10)
                        }
                        onChange={(e) =>
                            setDate(e.target.value)
                        }
                    />
                </label>

                <label>
                    Choose a time

                    <select
                        value={time}
                        onChange={(e) =>
                            setTime(e.target.value)
                        }
                    >
                        {[
                            '09:00',
                            '10:00',
                            '11:30',
                            '14:00',
                            '16:30',
                        ].map((t) => (
                            <option key={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    What can we help with?

                    <textarea
                        required
                        placeholder="Briefly describe your concern"
                        onChange={(e) =>
                            setReason(e.target.value)
                        }
                    />
                </label>

                <button className="btn full">
                    Confirm appointment
                </button>
            </form>
        </div>
    );
}

function How() {
    return (
        <main className="page how">
            <p className="eyebrow">
                HOW MEDICARE WORKS
            </p>

            <h1>
                Care, in three <em>simple steps.</em>
            </h1>

            <div className="steps">
                {[
                    [
                        '01',
                        'Find your fit',
                        'Search verified doctors by specialty, location, or the kind of care you need.',
                    ],
                    [
                        '02',
                        'Choose your time',
                        'See availability at a glance and book a time that fits your life.',
                    ],
                    [
                        '03',
                        'Feel supported',
                        'Keep appointments and health records in one secure, private place.',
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
