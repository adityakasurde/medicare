import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import StatusBadge from './StatusBadge';
import RecordModal from './RecordModal';

const DAYS_OF_WEEK = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export default function DoctorPortal({ user }) {
    const [activeTab, setActiveTab] = useState('appointments'); // 'appointments' | 'availability' | 'profile'

    // Appointments state
    const [appointments, setAppointments] = useState([]);
    const [loadingAppts, setLoadingAppts] = useState(true);
    const [apptError, setApptError] = useState('');
    const [actionLoading, setActionLoading] = useState(null);

    // Availability state
    const [availabilities, setAvailabilities] = useState([]);
    const [loadingAvail, setLoadingAvail] = useState(false);
    const [availError, setAvailError] = useState('');
    const [newSlot, setNewSlot] = useState({
        dayOfWeek: 'MONDAY',
        startTime: '09:00:00',
        endTime: '17:00:00',
        slotDuration: 30,
        active: true,
    });
    const [addingSlot, setAddingSlot] = useState(false);

    // Profile state
    const [profile, setProfile] = useState(null);
    const [loadingProfile, setLoadingProfile] = useState(false);
    const [profileMsg, setProfileMsg] = useState('');
    const [profileError, setProfileError] = useState('');
    const [savingProfile, setSavingProfile] = useState(false);

    // Medical record modal for writing
    const [activeRecordAppt, setActiveRecordAppt] = useState(null);
    const [recordForm, setRecordForm] = useState({
        diagnosis: '',
        symptoms: '',
        prescription: '',
        doctorNotes: '',
        treatment: '',
    });
    const [savingRecord, setSavingRecord] = useState(false);
    const [recordError, setRecordError] = useState('');

    // Inspect existing record modal
    const [inspectApptId, setInspectApptId] = useState(null);

    // Notifications
    const [toast, setToast] = useState('');

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(''), 4000);
    };

    // Load doctor appointments
    const loadAppointments = () => {
        setLoadingAppts(true);
        setApptError('');
        api.get('/appointments/doctor')
            .then((data) => {
                setAppointments(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                setApptError(err.message || 'Failed to load doctor appointments.');
            })
            .finally(() => {
                setLoadingAppts(false);
            });
    };

    // Load availability
    const loadAvailability = () => {
        setLoadingAvail(true);
        setAvailError('');
        api.get('/doctor/availability')
            .then((data) => {
                setAvailabilities(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                setAvailError(err.message || 'Failed to load availability schedule.');
            })
            .finally(() => {
                setLoadingAvail(false);
            });
    };

    // Load profile
    const loadProfile = () => {
        setLoadingProfile(true);
        setProfileError('');
        api.get('/doctor/profile')
            .then((data) => {
                setProfile(data);
            })
            .catch((err) => {
                setProfileError(err.message || 'Failed to load doctor profile.');
            })
            .finally(() => {
                setLoadingProfile(false);
            });
    };

    useEffect(() => {
        loadAppointments();
    }, []);

    useEffect(() => {
        if (activeTab === 'availability') loadAvailability();
        if (activeTab === 'profile') loadProfile();
    }, [activeTab]);

    // Actions on appointments
    const handleApprove = async (id) => {
        setActionLoading(id);
        try {
            await api.put(`/appointments/${id}/approve`);
            showToast('Appointment approved.');
            loadAppointments();
        } catch (err) {
            alert(err.message || 'Could not approve appointment.');
        } finally {
            setActionLoading(null);
        }
    };

    const handleReject = async (id) => {
        if (!window.confirm('Are you sure you want to reject this appointment?')) return;
        setActionLoading(id);
        try {
            await api.put(`/appointments/${id}/reject`);
            showToast('Appointment rejected.');
            loadAppointments();
        } catch (err) {
            alert(err.message || 'Could not reject appointment.');
        } finally {
            setActionLoading(null);
        }
    };

    const handleComplete = async (id) => {
        setActionLoading(id);
        try {
            await api.put(`/appointments/${id}/complete`);
            showToast('Appointment completed. You can now add medical records.');
            loadAppointments();
        } catch (err) {
            alert(err.message || 'Could not complete appointment.');
        } finally {
            setActionLoading(null);
        }
    };

    // Save medical record
    const submitMedicalRecord = async (e) => {
        e.preventDefault();
        setSavingRecord(true);
        setRecordError('');

        try {
            await api.post('/medical-records', {
                appointment: { id: activeRecordAppt.id },
                diagnosis: recordForm.diagnosis,
                symptoms: recordForm.symptoms,
                prescription: recordForm.prescription,
                doctorNotes: recordForm.doctorNotes,
                treatment: recordForm.treatment,
            });
            showToast('Medical record recorded successfully.');
            setActiveRecordAppt(null);
            setRecordForm({ diagnosis: '', symptoms: '', prescription: '', doctorNotes: '', treatment: '' });
            loadAppointments();
        } catch (err) {
            setRecordError(err.message || 'Failed to save medical record.');
        } finally {
            setSavingRecord(false);
        }
    };

    // Add availability slot
    const handleAddSlot = async (e) => {
        e.preventDefault();
        setAddingSlot(true);
        setAvailError('');

        try {
            await api.post('/doctor/availability', newSlot);
            showToast('Availability schedule added.');
            loadAvailability();
        } catch (err) {
            setAvailError(err.message || 'Failed to add availability slot.');
        } finally {
            setAddingSlot(false);
        }
    };

    const handleRemoveSlot = async (id) => {
        if (!window.confirm('Delete this availability schedule?')) return;
        try {
            await api.delete(`/doctor/availability/${id}`);
            showToast('Availability slot removed.');
            loadAvailability();
        } catch (err) {
            alert(err.message || 'Failed to remove slot.');
        }
    };

    // Save profile
    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        setProfileMsg('');
        setProfileError('');

        try {
            const updated = await api.put('/doctor/profile', {
                qualification: profile.qualification,
                experience: profile.experience ? parseInt(profile.experience, 10) : 0,
                consultationFee: profile.consultationFee,
                location: profile.location,
                about: profile.about,
            });
            setProfile(updated);
            setProfileMsg('Doctor profile updated successfully.');
        } catch (err) {
            setProfileError(err.message || 'Failed to update profile.');
        } finally {
            setSavingProfile(false);
        }
    };

    if (user.status === 'PENDING') {
        return (
            <main className="page dashboard">
                <div className="empty">
                    <span>⏱</span>
                    <h3>Your doctor account is pending admin verification.</h3>
                    <p>An administrator will review your medical credentials. You will be able to manage appointments once verified.</p>
                </div>
            </main>
        );
    }

    if (user.status === 'REJECTED') {
        return (
            <main className="page dashboard">
                <div className="empty">
                    <span>✕</span>
                    <h3>Doctor account verification was declined.</h3>
                    <p>Please reach out to the hospital administrator or MediCare support for assistance.</p>
                </div>
            </main>
        );
    }

    const pendingAppts = appointments.filter((a) => a.status === 'PENDING');
    const approvedAppts = appointments.filter((a) => a.status === 'APPROVED');
    const completedAppts = appointments.filter((a) => a.status === 'COMPLETED');

    return (
        <main className="page dashboard">
            {toast && (
                <div className="toast">
                    {toast}
                    <button onClick={() => setToast('')}>×</button>
                </div>
            )}

            <div className="welcome">
                <div>
                    <p className="eyebrow">DOCTOR PRACTICE PORTAL</p>
                    <h1>
                        Welcome, <em>{user.name}</em>
                    </h1>
                    <p>Manage patient visits, update your availability, and document patient records.</p>
                </div>
            </div>

            {/* Quick Metrics */}
            <div className="stats" style={{ marginBottom: '30px' }}>
                <div>
                    <span>Pending Requests</span>
                    <b>{pendingAppts.length}</b>
                    <i>⏱</i>
                </div>
                <div>
                    <span>Confirmed Visits</span>
                    <b>{approvedAppts.length}</b>
                    <i>✓</i>
                </div>
                <div>
                    <span>Completed Visits</span>
                    <b>{completedAppts.length}</b>
                    <i>✦</i>
                </div>
            </div>

            {/* Tabs */}
            <div className="portal-tabs" style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid #dce7df', paddingBottom: '12px' }}>
                <button
                    className={`btn small ${activeTab === 'appointments' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('appointments')}
                >
                    Patient Appointments ({appointments.length})
                </button>
                <button
                    className={`btn small ${activeTab === 'availability' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('availability')}
                >
                    Availability & Working Hours
                </button>
                <button
                    className={`btn small ${activeTab === 'profile' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('profile')}
                >
                    Practice Profile
                </button>
            </div>

            {/* Tab 1: Appointments */}
            {activeTab === 'appointments' && (
                <section className="section appointment-section" style={{ padding: 0 }}>
                    <div className="section-head">
                        <h2>Patient Appointments Queue</h2>
                        <button className="text-btn" onClick={loadAppointments}>
                            ↻ Refresh
                        </button>
                    </div>

                    {loadingAppts ? (
                        <div style={{ textAlign: 'center', padding: '30px', color: '#66807b' }}>
                            Loading appointments...
                        </div>
                    ) : apptError ? (
                        <div className="error">{apptError}</div>
                    ) : appointments.length === 0 ? (
                        <div className="empty">
                            <span>♡</span>
                            <h3>No appointment requests yet.</h3>
                            <p>When patients book visits with your profile, they will appear here for review.</p>
                        </div>
                    ) : (
                        <div className="appointments">
                            {appointments.map((a) => (
                                <div className="appointment" key={a.id} style={{ alignItems: 'flex-start' }}>
                                    <div className="date-chip">
                                        <b>{String(a.date).slice(-2)}</b>
                                        <span>{String(a.date).slice(5, 7)}</span>
                                    </div>

                                    <div>
                                        <b style={{ fontSize: '15px' }}>{a.patient}</b>
                                        <p>
                                            Scheduled Time: <strong>{a.time}</strong> (Date: {a.date})
                                        </p>
                                        {a.reason && (
                                            <p style={{ color: '#44645f', marginTop: '4px', fontStyle: 'italic' }}>
                                                Patient concern: "{a.reason}"
                                            </p>
                                        )}
                                        <div style={{ marginTop: '8px' }}>
                                            <StatusBadge status={a.status} />
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '150px', alignItems: 'flex-end' }}>
                                        {a.status === 'PENDING' && (
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <button
                                                    className="btn small"
                                                    disabled={actionLoading === a.id}
                                                    onClick={() => handleApprove(a.id)}
                                                >
                                                    {actionLoading === a.id ? '...' : 'Approve'}
                                                </button>
                                                <button
                                                    className="btn small btn-outline"
                                                    style={{ color: '#ab493d', borderColor: '#e4b6b0' }}
                                                    disabled={actionLoading === a.id}
                                                    onClick={() => handleReject(a.id)}
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}

                                        {a.status === 'APPROVED' && (
                                            <button
                                                className="btn small"
                                                disabled={actionLoading === a.id}
                                                onClick={() => handleComplete(a.id)}
                                            >
                                                {actionLoading === a.id ? '...' : 'Mark Completed'}
                                            </button>
                                        )}

                                        {a.status === 'COMPLETED' && (
                                            <div style={{ display: 'flex', gap: '6px', flexDirection: 'column', alignItems: 'flex-end' }}>
                                                <button
                                                    className="btn small"
                                                    onClick={() => {
                                                        setActiveRecordAppt(a);
                                                        setRecordError('');
                                                    }}
                                                >
                                                    + Add Record
                                                </button>
                                                <button
                                                    className="text-btn"
                                                    style={{ fontSize: '11px' }}
                                                    onClick={() => setInspectApptId(a.id)}
                                                >
                                                    Inspect Record →
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Tab 2: Availability */}
            {activeTab === 'availability' && (
                <section style={{ padding: 0 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
                        <div>
                            <div className="section-head">
                                <h2>Active Working Schedule</h2>
                                <button className="text-btn" onClick={loadAvailability}>
                                    ↻ Refresh
                                </button>
                            </div>

                            {loadingAvail ? (
                                <div style={{ padding: '20px', color: '#66807b' }}>Loading schedule...</div>
                            ) : availError ? (
                                <div className="error">{availError}</div>
                            ) : availabilities.length === 0 ? (
                                <div className="empty">
                                    <p>No active working hours set. Add a consultation slot on the right.</p>
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gap: '10px' }}>
                                    {availabilities.map((slot) => (
                                        <div
                                            key={slot.id}
                                            style={{
                                                background: '#fff',
                                                border: '1px solid #e2eae4',
                                                borderRadius: '10px',
                                                padding: '14px 18px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                            }}
                                        >
                                            <div>
                                                <strong style={{ color: '#165f59', fontSize: '14px' }}>
                                                    {slot.dayOfWeek}
                                                </strong>
                                                <div style={{ fontSize: '12px', color: '#68827c', marginTop: '2px' }}>
                                                    {slot.startTime?.slice(0, 5)} - {slot.endTime?.slice(0, 5)} ·{' '}
                                                    {slot.slotDuration || 30} min visits
                                                </div>
                                            </div>

                                            <button
                                                className="text-btn"
                                                style={{ color: '#b54e44', fontSize: '12px' }}
                                                onClick={() => handleRemoveSlot(slot.id)}
                                            >
                                                Delete Slot
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2eae4', height: 'fit-content' }}>
                            <h3 style={{ marginTop: 0, color: '#163d3a' }}>Add Consultation Hours</h3>
                            <p style={{ fontSize: '12px', color: '#6a817d', marginBottom: '16px' }}>
                                Configure recurring weekly availability for patients to book visits.
                            </p>

                            <form onSubmit={handleAddSlot} style={{ display: 'grid', gap: '12px' }}>
                                <label>
                                    Day of Week
                                    <select
                                        value={newSlot.dayOfWeek}
                                        onChange={(e) => setNewSlot({ ...newSlot, dayOfWeek: e.target.value })}
                                    >
                                        {DAYS_OF_WEEK.map((d) => (
                                            <option key={d} value={d}>
                                                {d}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                    <label>
                                        Start Time
                                        <input
                                            type="time"
                                            required
                                            value={newSlot.startTime.slice(0, 5)}
                                            onChange={(e) => setNewSlot({ ...newSlot, startTime: `${e.target.value}:00` })}
                                        />
                                    </label>
                                    <label>
                                        End Time
                                        <input
                                            type="time"
                                            required
                                            value={newSlot.endTime.slice(0, 5)}
                                            onChange={(e) => setNewSlot({ ...newSlot, endTime: `${e.target.value}:00` })}
                                        />
                                    </label>
                                </div>

                                <label>
                                    Visit Duration (Minutes)
                                    <select
                                        value={newSlot.slotDuration}
                                        onChange={(e) => setNewSlot({ ...newSlot, slotDuration: parseInt(e.target.value, 10) })}
                                    >
                                        <option value={15}>15 minutes</option>
                                        <option value={30}>30 minutes</option>
                                        <option value={45}>45 minutes</option>
                                        <option value={60}>60 minutes</option>
                                    </select>
                                </label>

                                <button className="btn full" type="submit" disabled={addingSlot} style={{ marginTop: '8px' }}>
                                    {addingSlot ? 'Saving Schedule...' : '+ Add Schedule'}
                                </button>
                            </form>
                        </div>
                    </div>
                </section>
            )}

            {/* Tab 3: Practice Profile */}
            {activeTab === 'profile' && (
                <section style={{ background: '#fff', padding: '30px', borderRadius: '12px', border: '1px solid #e2eae4', maxWidth: '680px' }}>
                    <h2 style={{ marginTop: 0 }}>Doctor Profile & Qualifications</h2>
                    <p style={{ color: '#68827c', fontSize: '13px', marginBottom: '20px' }}>
                        This information is displayed publicly to patients searching for doctors.
                    </p>

                    {profileMsg && <div style={{ background: '#e5f5ea', color: '#277a4e', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>{profileMsg}</div>}
                    {profileError && <div className="error">{profileError}</div>}

                    {loadingProfile ? (
                        <div style={{ padding: '20px', color: '#66807b' }}>Loading profile...</div>
                    ) : profile ? (
                        <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: '14px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <label>
                                    Full Name
                                    <input
                                        type="text"
                                        disabled
                                        value={profile.user?.name || user.name}
                                        style={{ background: '#f5f7f6', color: '#68827c' }}
                                    />
                                </label>
                                <label>
                                    Specialization
                                    <input
                                        type="text"
                                        disabled
                                        value={profile.specialization?.name || 'General Care'}
                                        style={{ background: '#f5f7f6', color: '#68827c' }}
                                    />
                                </label>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <label>
                                    Qualifications & Degrees
                                    <input
                                        type="text"
                                        placeholder="e.g. MBBS, MD Cardiology"
                                        value={profile.qualification || ''}
                                        onChange={(e) => setProfile({ ...profile, qualification: e.target.value })}
                                    />
                                </label>
                                <label>
                                    Years of Experience
                                    <input
                                        type="number"
                                        min="0"
                                        value={profile.experience || 0}
                                        onChange={(e) => setProfile({ ...profile, experience: e.target.value })}
                                    />
                                </label>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <label>
                                    Consultation Fee (₹)
                                    <input
                                        type="number"
                                        step="50"
                                        min="0"
                                        value={profile.consultationFee || 500}
                                        onChange={(e) => setProfile({ ...profile, consultationFee: e.target.value })}
                                    />
                                </label>
                                <label>
                                    Practice Location / Hospital
                                    <input
                                        type="text"
                                        placeholder="e.g. Bengaluru Central Clinic"
                                        value={profile.location || ''}
                                        onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                                    />
                                </label>
                            </div>

                            <label>
                                About Me / Clinical Philosophy
                                <textarea
                                    rows="4"
                                    placeholder="Describe your medical background, special focus areas, and patient approach..."
                                    value={profile.about || ''}
                                    onChange={(e) => setProfile({ ...profile, about: e.target.value })}
                                />
                            </label>

                            <button className="btn" type="submit" disabled={savingProfile} style={{ marginTop: '10px' }}>
                                {savingProfile ? 'Saving Changes...' : 'Update Doctor Profile'}
                            </button>
                        </form>
                    ) : null}
                </section>
            )}

            {/* Modal to write a medical record for a completed appointment */}
            {activeRecordAppt && (
                <div className="modal-backdrop">
                    <form className="modal" onSubmit={submitMedicalRecord} style={{ maxWidth: '600px' }}>
                        <button type="button" className="close" onClick={() => setActiveRecordAppt(null)}>
                            ×
                        </button>

                        <p className="eyebrow">CLINICAL DOCUMENTATION</p>
                        <h2>Record Medical Notes</h2>
                        <p>
                            Patient: <strong>{activeRecordAppt.patient}</strong> · Visit Date: {activeRecordAppt.date}
                        </p>

                        {recordError && <div className="error">{recordError}</div>}

                        <label>
                            Diagnosis
                            <input
                                type="text"
                                required
                                placeholder="Primary clinical diagnosis..."
                                value={recordForm.diagnosis}
                                onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                            />
                        </label>

                        <label>
                            Reported Symptoms
                            <input
                                type="text"
                                placeholder="Patient reported symptoms..."
                                value={recordForm.symptoms}
                                onChange={(e) => setRecordForm({ ...recordForm, symptoms: e.target.value })}
                            />
                        </label>

                        <label>
                            Prescription & Dosage (Rx)
                            <textarea
                                required
                                rows="3"
                                placeholder="Medications, dosages, frequency, duration..."
                                value={recordForm.prescription}
                                onChange={(e) => setRecordForm({ ...recordForm, prescription: e.target.value })}
                            />
                        </label>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <label>
                                Treatment Plan
                                <input
                                    type="text"
                                    placeholder="e.g. Rest, physiotherapy, tests..."
                                    value={recordForm.treatment}
                                    onChange={(e) => setRecordForm({ ...recordForm, treatment: e.target.value })}
                                />
                            </label>
                            <label>
                                Doctor Advice / Follow-up Notes
                                <input
                                    type="text"
                                    placeholder="Follow up in 2 weeks..."
                                    value={recordForm.doctorNotes}
                                    onChange={(e) => setRecordForm({ ...recordForm, doctorNotes: e.target.value })}
                                />
                            </label>
                        </div>

                        <button className="btn full" type="submit" disabled={savingRecord} style={{ marginTop: '10px' }}>
                            {savingRecord ? 'Submitting Clinical Record...' : 'Save & Issue Medical Record'}
                        </button>
                    </form>
                </div>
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
