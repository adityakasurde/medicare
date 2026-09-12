import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import StatusBadge from './StatusBadge';
import RecordModal from './RecordModal';

export default function PatientPortal({ user, setScreen }) {
    const [activeTab, setActiveTab] = useState('appointments'); // 'appointments' | 'profile' | 'history'

    // Appointments state
    const [appointments, setAppointments] = useState([]);
    const [loadingAppts, setLoadingAppts] = useState(true);
    const [apptError, setApptError] = useState('');

    // Profile state
    const [profile, setProfile] = useState(null);
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [profileMsg, setProfileMsg] = useState('');
    const [profileError, setProfileError] = useState('');
    const [savingProfile, setSavingProfile] = useState(false);

    // Medical history state
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [historyError, setHistoryError] = useState('');

    // Modal state for viewing an individual medical record
    const [inspectApptId, setInspectApptId] = useState(null);

    // Fetch appointments
    const loadAppointments = () => {
        setLoadingAppts(true);
        setApptError('');
        api.get('/appointments/patient')
            .then((data) => {
                setAppointments(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                setApptError(err.message || 'Failed to load appointments.');
            })
            .finally(() => {
                setLoadingAppts(false);
            });
    };

    // Fetch patient profile
    const loadProfile = () => {
        setLoadingProfile(true);
        setProfileError('');
        api.get('/patients/profile')
            .then((data) => {
                setProfile(data);
            })
            .catch((err) => {
                setProfileError(err.message || 'Failed to load profile.');
            })
            .finally(() => {
                setLoadingProfile(false);
            });
    };

    // Fetch medical history
    const loadHistory = () => {
        setLoadingHistory(true);
        setHistoryError('');
        api.get('/patients/medical-history')
            .then((data) => {
                setHistory(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                setHistoryError(err.message || 'Failed to load medical history.');
            })
            .finally(() => {
                setLoadingHistory(false);
            });
    };

    useEffect(() => {
        loadAppointments();
        loadProfile();
    }, []);

    useEffect(() => {
        if (activeTab === 'history') {
            loadHistory();
        }
    }, [activeTab]);

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        setProfileMsg('');
        setProfileError('');

        try {
            const updated = await api.put('/patients/profile', {
                gender: profile.gender,
                dateOfBirth: profile.dateOfBirth,
                address: profile.address,
                bloodGroup: profile.bloodGroup,
                emergencyContact: profile.emergencyContact,
            });
            setProfile(updated);
            setProfileMsg('Your profile has been saved successfully.');
        } catch (err) {
            setProfileError(err.message || 'Failed to update profile.');
        } finally {
            setSavingProfile(false);
        }
    };

    const handleCancelAppointment = async (id) => {
        if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
        try {
            await api.put(`/appointments/${id}/cancel`);
            loadAppointments();
        } catch (err) {
            alert(err.message || 'Unable to cancel appointment.');
        }
    };

    const upcoming = appointments.filter((a) => ['PENDING', 'APPROVED', 'RESCHEDULED'].includes(a.status));
    const completed = appointments.filter((a) => a.status === 'COMPLETED');

    return (
        <main className="page dashboard">
            <div className="welcome">
                <div>
                    <p className="eyebrow">PATIENT HEALTH PORTAL</p>
                    <h1>
                        Good day, <em>{user?.name?.split(' ')[0] || 'Patient'}</em>.
                    </h1>
                    <p>Track your health journey, upcoming visits, and consultation records.</p>
                </div>

                <button className="btn" onClick={() => setScreen('find')}>
                    + Book an appointment
                </button>
            </div>

            {/* Quick Metrics */}
            <div className="stats" style={{ marginBottom: '30px' }}>
                <div>
                    <span>Upcoming Visits</span>
                    <b>{upcoming.length}</b>
                    <i>^</i>
                </div>
                <div>
                    <span>Total Appointments</span>
                    <b>{appointments.length}</b>
                    <i>o</i>
                </div>
                <div>
                    <span>Completed Visits</span>
                    <b>{completed.length}</b>
                    <i>v</i>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="portal-tabs" style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid #dce7df', paddingBottom: '12px' }}>
                <button
                    className={`btn small ${activeTab === 'appointments' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('appointments')}
                >
                    My Appointments ({appointments.length})
                </button>
                <button
                    className={`btn small ${activeTab === 'profile' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('profile')}
                >
                    Personal Profile
                </button>
                <button
                    className={`btn small ${activeTab === 'history' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('history')}
                >
                    Medical Records History
                </button>
            </div>

            {/* Tab 1: Appointments */}
            {activeTab === 'appointments' && (
                <section className="section appointment-section" style={{ padding: 0 }}>
                    <div className="section-head">
                        <h2>Scheduled Appointments</h2>
                        <button className="text-btn" onClick={loadAppointments}>
                            Refresh
                        </button>
                    </div>

                    {loadingAppts ? (
                        <div style={{ textAlign: 'center', padding: '30px', color: '#66807b' }}>
                            Loading your appointments...
                        </div>
                    ) : apptError ? (
                        <div className="error">{apptError}</div>
                    ) : appointments.length === 0 ? (
                        <div className="empty">
                            <span>+</span>
                            <h3>No appointments yet.</h3>
                            <p>Find a verified specialist and schedule a convenient visit today.</p>
                            <button className="btn" onClick={() => setScreen('find')}>
                                Find doctors
                            </button>
                        </div>
                    ) : (
                        <div className="appointments">
                            {appointments.map((a) => (
                                <div className="appointment" key={a.id}>
                                    <div className="date-chip">
                                        <b>{String(a.date).slice(-2)}</b>
                                        <span>{String(a.date).slice(5, 7)}</span>
                                    </div>

                                    <div>
                                        <b>{a.doctor}</b>
                                        <p>
                                            {a.specialization} · Visit Time: {a.time}
                                        </p>
                                        {a.reason && (
                                            <p style={{ fontStyle: 'italic', color: '#55726c' }}>
                                                Reason: "{a.reason}"
                                            </p>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <StatusBadge status={a.status} />

                                        {a.status === 'COMPLETED' && (
                                            <button
                                                className="btn small btn-outline"
                                                onClick={() => setInspectApptId(a.id)}
                                            >
                                                View Medical Record
                                            </button>
                                        )}

                                        {['PENDING', 'APPROVED'].includes(a.status) && (
                                            <button
                                                className="text-btn"
                                                style={{ color: '#b54e44', fontSize: '12px' }}
                                                onClick={() => handleCancelAppointment(a.id)}
                                            >
                                                Cancel
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Tab 2: Profile */}
            {activeTab === 'profile' && (
                <section style={{ background: '#fff', padding: '30px', borderRadius: '12px', border: '1px solid #e2eae4', maxWidth: '650px' }}>
                    <h2 style={{ marginTop: 0 }}>Patient Profile Details</h2>
                    <p style={{ color: '#68827c', fontSize: '13px', marginBottom: '20px' }}>
                        Ensure your clinical and emergency contact details are kept up to date.
                    </p>

                    {profileMsg && <div style={{ background: '#e5f5ea', color: '#277a4e', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>{profileMsg}</div>}
                    {profileError && <div className="error">{profileError}</div>}

                    {loadingProfile ? (
                        <div style={{ padding: '20px', color: '#66807b' }}>Loading profile...</div>
                    ) : profile ? (
                        <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: '14px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <label>
                                    Full Name (Account)
                                    <input
                                        type="text"
                                        disabled
                                        value={profile.user?.name || user?.name || ''}
                                        style={{ background: '#f5f7f6', color: '#68827c' }}
                                    />
                                </label>
                                <label>
                                    Email Address
                                    <input
                                        type="email"
                                        disabled
                                        value={profile.user?.email || user?.email || ''}
                                        style={{ background: '#f5f7f6', color: '#68827c' }}
                                    />
                                </label>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <label>
                                    Gender
                                    <select
                                        value={profile.gender || ''}
                                        onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="FEMALE">Female</option>
                                        <option value="MALE">Male</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </label>

                                <label>
                                    Date of Birth
                                    <input
                                        type="date"
                                        value={profile.dateOfBirth || ''}
                                        onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                                    />
                                </label>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <label>
                                    Blood Group
                                    <select
                                        value={profile.bloodGroup || ''}
                                        onChange={(e) => setProfile({ ...profile, bloodGroup: e.target.value })}
                                    >
                                        <option value="">Select Blood Group</option>
                                        <option value="A+">A+</option>
                                        <option value="A-">A-</option>
                                        <option value="B+">B+</option>
                                        <option value="B-">B-</option>
                                        <option value="AB+">AB+</option>
                                        <option value="AB-">AB-</option>
                                        <option value="O+">O+</option>
                                        <option value="O-">O-</option>
                                    </select>
                                </label>

                                <label>
                                    Emergency Contact Number
                                    <input
                                        type="tel"
                                        placeholder="e.g. 9876543210"
                                        value={profile.emergencyContact || ''}
                                        onChange={(e) => setProfile({ ...profile, emergencyContact: e.target.value })}
                                    />
                                </label>
                            </div>

                            <label>
                                Residential Address
                                <input
                                    type="text"
                                    placeholder="Street, City, Postal Code"
                                    value={profile.address || ''}
                                    onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                                />
                            </label>

                            <button className="btn" type="submit" disabled={savingProfile} style={{ marginTop: '10px' }}>
                                {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                            </button>
                        </form>
                    ) : null}
                </section>
            )}

            {/* Tab 3: Medical Records History */}
            {activeTab === 'history' && (
                <section style={{ padding: 0 }}>
                    <div className="section-head">
                        <h2>Your Medical Records & Prescriptions</h2>
                        <button className="text-btn" onClick={loadHistory}>
                            Refresh
                        </button>
                    </div>

                    {loadingHistory ? (
                        <div style={{ textAlign: 'center', padding: '30px', color: '#66807b' }}>
                            Loading medical history...
                        </div>
                    ) : historyError ? (
                        <div className="error">{historyError}</div>
                    ) : history.length === 0 ? (
                        <div className="empty">
                            <span>*</span>
                            <h3>No medical records yet.</h3>
                            <p>After your consultation is completed by a doctor, their diagnosis and prescription will appear here.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '16px' }}>
                            {history.map((item) => (
                                <article
                                    key={item.id}
                                    style={{
                                        background: '#fff',
                                        border: '1px solid #e2eae4',
                                        borderRadius: '12px',
                                        padding: '20px',
                                        boxShadow: '0 4px 12px #00000008',
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eef3f0', paddingBottom: '12px', marginBottom: '14px' }}>
                                        <div>
                                            <span className="eyebrow" style={{ margin: 0 }}>
                                                VISIT ON {item.appointment?.appointmentDate || 'Recent'}
                                            </span>
                                            <h3 style={{ margin: '4px 0 0', color: '#165f59' }}>
                                                {item.doctor?.user?.name || 'Dr. Specialist'}
                                            </h3>
                                            <span style={{ fontSize: '12px', color: '#69817c' }}>
                                                {item.doctor?.specialization?.name || 'Specialist'}
                                            </span>
                                        </div>
                                        <span style={{ fontSize: '11px', color: '#889e99' }}>
                                            Record #{item.id}
                                        </span>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', fontSize: '13px' }}>
                                        <div>
                                            <strong>Diagnosis:</strong>
                                            <p style={{ margin: '4px 0', color: '#274441' }}>{item.diagnosis || 'None specified'}</p>
                                        </div>
                                        <div>
                                            <strong>Observed Symptoms:</strong>
                                            <p style={{ margin: '4px 0', color: '#274441' }}>{item.symptoms || 'None recorded'}</p>
                                        </div>
                                    </div>

                                    {item.prescription && (
                                        <div style={{ marginTop: '12px', background: '#fffaf3', border: '1px solid #fae8d4', padding: '10px 14px', borderRadius: '8px', fontSize: '13px' }}>
                                            <strong style={{ color: '#b06518' }}>Prescription:</strong>
                                            <p style={{ margin: '4px 0 0', color: '#382f25', whiteSpace: 'pre-wrap' }}>
                                                {item.prescription}
                                            </p>
                                        </div>
                                    )}

                                    {item.doctorNotes && (
                                        <div style={{ marginTop: '10px', fontSize: '13px' }}>
                                            <strong style={{ color: '#577670' }}>Doctor Notes:</strong>
                                            <p style={{ margin: '4px 0 0', color: '#44635d' }}>{item.doctorNotes}</p>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Inspect Record Modal */}
            {inspectApptId && (
                <RecordModal
                    appointmentId={inspectApptId}
                    onClose={() => setInspectApptId(null)}
                />
            )}
        </main>
    );
}
