import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import StatusBadge from './StatusBadge';

export default function AdminPortal({ user }) {
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'doctors' | 'patients' | 'appointments' | 'specs'

    // Dashboard metrics
    const [metrics, setMetrics] = useState(null);
    const [loadingMetrics, setLoadingMetrics] = useState(true);

    // Pending doctors
    const [pendingDoctors, setPendingDoctors] = useState([]);
    const [loadingPending, setLoadingPending] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);

    // All doctors
    const [allDoctors, setAllDoctors] = useState([]);
    const [loadingDoctors, setLoadingDoctors] = useState(false);

    // All patients
    const [allPatients, setAllPatients] = useState([]);
    const [loadingPatients, setLoadingPatients] = useState(false);

    // All appointments
    const [allAppointments, setAllAppointments] = useState([]);
    const [loadingAppts, setLoadingAppts] = useState(false);

    // Specializations
    const [specializations, setSpecializations] = useState([]);
    const [loadingSpecs, setLoadingSpecs] = useState(false);
    const [newSpecName, setNewSpecName] = useState('');
    const [newSpecDesc, setNewSpecDesc] = useState('');
    const [addingSpec, setAddingSpec] = useState(false);

    // Messages
    const [toast, setToast] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(''), 4000);
    };

    // Load metrics & pending
    const loadOverview = () => {
        setLoadingMetrics(true);
        setLoadingPending(true);
        setErrorMsg('');

        api.get('/admin/dashboard')
            .then((data) => setMetrics(data))
            .catch((err) => setErrorMsg(err.message || 'Failed to load dashboard metrics.'))
            .finally(() => setLoadingMetrics(false));

        api.get('/admin/doctors/pending')
            .then((data) => setPendingDoctors(Array.isArray(data) ? data : []))
            .catch((err) => setErrorMsg(err.message || 'Failed to load pending doctors.'))
            .finally(() => setLoadingPending(false));
    };

    // Load doctors
    const loadDoctors = () => {
        setLoadingDoctors(true);
        api.get('/admin/doctors')
            .then((data) => setAllDoctors(Array.isArray(data) ? data : []))
            .catch((err) => setErrorMsg(err.message || 'Failed to load doctors.'))
            .finally(() => setLoadingDoctors(false));
    };

    // Load patients
    const loadPatients = () => {
        setLoadingPatients(true);
        api.get('/admin/patients')
            .then((data) => setAllPatients(Array.isArray(data) ? data : []))
            .catch((err) => setErrorMsg(err.message || 'Failed to load patients.'))
            .finally(() => setLoadingPatients(false));
    };

    // Load appointments
    const loadAppointments = () => {
        setLoadingAppts(true);
        api.get('/admin/appointments')
            .then((data) => setAllAppointments(Array.isArray(data) ? data : []))
            .catch((err) => setErrorMsg(err.message || 'Failed to load appointments.'))
            .finally(() => setLoadingAppts(false));
    };

    // Load specs
    const loadSpecializations = () => {
        setLoadingSpecs(true);
        api.get('/admin/specializations')
            .then((data) => setSpecializations(Array.isArray(data) ? data : []))
            .catch((err) => setErrorMsg(err.message || 'Failed to load specializations.'))
            .finally(() => setLoadingSpecs(false));
    };

    useEffect(() => {
        loadOverview();
    }, []);

    useEffect(() => {
        if (activeTab === 'doctors') loadDoctors();
        if (activeTab === 'patients') loadPatients();
        if (activeTab === 'appointments') loadAppointments();
        if (activeTab === 'specs') loadSpecializations();
    }, [activeTab]);

    // Approve doctor
    const handleApprove = async (id) => {
        setActionLoading(id);
        try {
            await api.put(`/admin/doctors/${id}/approve`);
            showToast('Doctor approved successfully.');
            loadOverview();
            if (activeTab === 'doctors') loadDoctors();
        } catch (err) {
            alert(err.message || 'Failed to approve doctor.');
        } finally {
            setActionLoading(null);
        }
    };

    // Reject doctor
    const handleReject = async (id) => {
        if (!window.confirm('Reject this doctor application?')) return;
        setActionLoading(id);
        try {
            await api.put(`/admin/doctors/${id}/reject`);
            showToast('Doctor rejected.');
            loadOverview();
            if (activeTab === 'doctors') loadDoctors();
        } catch (err) {
            alert(err.message || 'Failed to reject doctor.');
        } finally {
            setActionLoading(null);
        }
    };

    // Toggle doctor active state
    const handleToggleDoctorState = async (id, currentState) => {
        const nextAction = currentState === 'ACTIVE' ? 'deactivate' : 'activate';
        try {
            await api.put(`/admin/doctors/${id}/${nextAction}`);
            showToast(`Doctor marked as ${nextAction}d.`);
            loadDoctors();
        } catch (err) {
            alert(err.message || 'Failed to change doctor state.');
        }
    };

    // Add specialization
    const handleAddSpec = async (e) => {
        e.preventDefault();
        if (!newSpecName.trim()) return;
        setAddingSpec(true);
        try {
            await api.post('/admin/specializations', {
                name: newSpecName.trim(),
                description: newSpecDesc.trim(),
            });
            showToast('Specialization added successfully.');
            setNewSpecName('');
            setNewSpecDesc('');
            loadSpecializations();
        } catch (err) {
            alert(err.message || 'Failed to add specialization.');
        } finally {
            setAddingSpec(false);
        }
    };

    // Delete specialization
    const handleDeleteSpec = async (id) => {
        if (!window.confirm('Are you sure you want to delete this specialization?')) return;
        try {
            await api.delete(`/admin/specializations/${id}`);
            showToast('Specialization deleted.');
            loadSpecializations();
        } catch (err) {
            alert(err.message || 'Failed to delete specialization.');
        }
    };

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
                    <p className="eyebrow">ADMINISTRATIVE OPERATIONS</p>
                    <h1>
                        Hospital Admin Portal — <em>{user?.name || 'Administrator'}</em>
                    </h1>
                    <p>Oversee hospital staff, doctor credential approvals, patients, and master records.</p>
                </div>
            </div>

            {errorMsg && <div className="error" style={{ marginBottom: '16px' }}>{errorMsg}</div>}

            {/* Quick Metrics Cards */}
            <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: '25px' }}>
                <div>
                    <span>Total Patients</span>
                    <b>{loadingMetrics ? '...' : metrics?.totalPatients ?? 0}</b>
                    <i>👥</i>
                </div>
                <div>
                    <span>Total Doctors</span>
                    <b>{loadingMetrics ? '...' : metrics?.totalDoctors ?? 0}</b>
                    <i>🩺</i>
                </div>
                <div>
                    <span>Total Appointments</span>
                    <b>{loadingMetrics ? '...' : metrics?.totalAppointments ?? 0}</b>
                    <i>📅</i>
                </div>
                <div>
                    <span>Pending Visits</span>
                    <b>{loadingMetrics ? '...' : metrics?.pendingAppointments ?? 0}</b>
                    <i>⏱</i>
                </div>
                <div>
                    <span>Completed Visits</span>
                    <b>{loadingMetrics ? '...' : metrics?.completedAppointments ?? 0}</b>
                    <i>✓</i>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="portal-tabs" style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid #dce7df', paddingBottom: '12px', flexWrap: 'wrap' }}>
                <button
                    className={`btn small ${activeTab === 'overview' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Overview & Approvals ({pendingDoctors.length})
                </button>
                <button
                    className={`btn small ${activeTab === 'doctors' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('doctors')}
                >
                    Doctors Directory
                </button>
                <button
                    className={`btn small ${activeTab === 'patients' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('patients')}
                >
                    Patients Directory
                </button>
                <button
                    className={`btn small ${activeTab === 'appointments' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('appointments')}
                >
                    All Appointments
                </button>
                <button
                    className={`btn small ${activeTab === 'specs' ? '' : 'btn-outline'}`}
                    onClick={() => setActiveTab('specs')}
                >
                    Medical Specializations
                </button>
            </div>

            {/* Tab 1: Overview & Pending Approvals */}
            {activeTab === 'overview' && (
                <section className="section appointment-section" style={{ padding: 0 }}>
                    <div className="section-head">
                        <div>
                            <h2>Pending Doctor Verifications</h2>
                            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#68827c' }}>
                                New doctor registrations require administrative review before accessing the system.
                            </p>
                        </div>
                        <button className="text-btn" onClick={loadOverview}>
                            ↻ Refresh
                        </button>
                    </div>

                    {loadingPending ? (
                        <div style={{ textAlign: 'center', padding: '25px', color: '#66807b' }}>
                            Loading pending doctors...
                        </div>
                    ) : pendingDoctors.length === 0 ? (
                        <div className="empty">
                            <span>✓</span>
                            <h3>All doctor registrations reviewed.</h3>
                            <p>No new doctor registrations are waiting for credential approval.</p>
                        </div>
                    ) : (
                        <div className="appointments">
                            {pendingDoctors.map((doc) => (
                                <div className="appointment" key={doc.id}>
                                    <div className="avatar" style={{ background: '#f5dcd7', color: '#883e35' }}>
                                        {doc.name ? doc.name.replace(/^Dr\.\s*/i, '')[0] : 'D'}
                                    </div>

                                    <div style={{ flex: 1 }}>
                                        <b style={{ fontSize: '15px' }}>{doc.name}</b>
                                        <p>
                                            <strong>{doc.specialization}</strong> · {doc.qualification || 'MBBS'} ·{' '}
                                            {doc.experience || 0} years experience
                                        </p>
                                        <p style={{ fontSize: '12px', color: '#69817c' }}>
                                            Email: {doc.email} · Registered:{' '}
                                            {doc.registeredAt ? new Date(doc.registeredAt).toLocaleDateString() : 'Recent'}
                                        </p>
                                    </div>

                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button
                                            className="btn small"
                                            disabled={actionLoading === doc.id}
                                            onClick={() => handleApprove(doc.id)}
                                        >
                                            {actionLoading === doc.id ? '...' : 'Approve Doctor'}
                                        </button>
                                        <button
                                            className="btn small btn-outline"
                                            style={{ color: '#ab493d', borderColor: '#e4b6b0' }}
                                            disabled={actionLoading === doc.id}
                                            onClick={() => handleReject(doc.id)}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Tab 2: Doctor Directory */}
            {activeTab === 'doctors' && (
                <section style={{ padding: 0 }}>
                    <div className="section-head">
                        <h2>Hospital Doctors Directory</h2>
                        <button className="text-btn" onClick={loadDoctors}>
                            ↻ Refresh
                        </button>
                    </div>

                    {loadingDoctors ? (
                        <div style={{ textAlign: 'center', padding: '25px', color: '#66807b' }}>Loading doctor list...</div>
                    ) : allDoctors.length === 0 ? (
                        <div className="empty">No doctors registered in the system.</div>
                    ) : (
                        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2eae4', overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                <thead>
                                    <tr style={{ background: '#f5f8f6', borderBottom: '1px solid #e2eae4' }}>
                                        <th style={{ padding: '12px 16px' }}>Doctor Name</th>
                                        <th style={{ padding: '12px 16px' }}>Specialization</th>
                                        <th style={{ padding: '12px 16px' }}>Qualifications</th>
                                        <th style={{ padding: '12px 16px' }}>Fee</th>
                                        <th style={{ padding: '12px 16px' }}>Status</th>
                                        <th style={{ padding: '12px 16px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allDoctors.map((doc) => (
                                        <tr key={doc.id} style={{ borderBottom: '1px solid #eef3f0' }}>
                                            <td style={{ padding: '12px 16px' }}>
                                                <strong>{doc.user?.name || 'Doctor'}</strong>
                                                <div style={{ fontSize: '11px', color: '#66807a' }}>{doc.user?.email}</div>
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>{doc.specialization?.name || 'General Care'}</td>
                                            <td style={{ padding: '12px 16px' }}>
                                                {doc.qualification || 'MBBS'} ({doc.experience || 0} yrs)
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>₹{doc.consultationFee ?? 500}</td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <StatusBadge status={doc.user?.status || 'ACTIVE'} />
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <button
                                                    className="btn small btn-outline"
                                                    style={{ fontSize: '11px', padding: '6px 10px' }}
                                                    onClick={() => handleToggleDoctorState(doc.id, doc.user?.status)}
                                                >
                                                    {doc.user?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {/* Tab 3: Patient Directory */}
            {activeTab === 'patients' && (
                <section style={{ padding: 0 }}>
                    <div className="section-head">
                        <h2>Registered Patients Directory</h2>
                        <button className="text-btn" onClick={loadPatients}>
                            ↻ Refresh
                        </button>
                    </div>

                    {loadingPatients ? (
                        <div style={{ textAlign: 'center', padding: '25px', color: '#66807b' }}>Loading patients...</div>
                    ) : allPatients.length === 0 ? (
                        <div className="empty">No patients registered.</div>
                    ) : (
                        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2eae4', overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                <thead>
                                    <tr style={{ background: '#f5f8f6', borderBottom: '1px solid #e2eae4' }}>
                                        <th style={{ padding: '12px 16px' }}>Patient Name</th>
                                        <th style={{ padding: '12px 16px' }}>Gender & DOB</th>
                                        <th style={{ padding: '12px 16px' }}>Blood Group</th>
                                        <th style={{ padding: '12px 16px' }}>Emergency Contact</th>
                                        <th style={{ padding: '12px 16px' }}>Address</th>
                                        <th style={{ padding: '12px 16px' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allPatients.map((p) => (
                                        <tr key={p.id} style={{ borderBottom: '1px solid #eef3f0' }}>
                                            <td style={{ padding: '12px 16px' }}>
                                                <strong>{p.user?.name}</strong>
                                                <div style={{ fontSize: '11px', color: '#66807a' }}>{p.user?.email} · {p.user?.phone || 'No phone'}</div>
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>
                                                {p.gender || 'Not specified'} {p.dateOfBirth ? `(${p.dateOfBirth})` : ''}
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>{p.bloodGroup || '—'}</td>
                                            <td style={{ padding: '12px 16px' }}>{p.emergencyContact || '—'}</td>
                                            <td style={{ padding: '12px 16px' }}>{p.address || '—'}</td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <StatusBadge status={p.user?.status || 'ACTIVE'} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {/* Tab 4: All Appointments */}
            {activeTab === 'appointments' && (
                <section style={{ padding: 0 }}>
                    <div className="section-head">
                        <h2>Master Appointments Register</h2>
                        <button className="text-btn" onClick={loadAppointments}>
                            ↻ Refresh
                        </button>
                    </div>

                    {loadingAppts ? (
                        <div style={{ textAlign: 'center', padding: '25px', color: '#66807b' }}>Loading appointments...</div>
                    ) : allAppointments.length === 0 ? (
                        <div className="empty">No appointments found.</div>
                    ) : (
                        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2eae4', overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                <thead>
                                    <tr style={{ background: '#f5f8f6', borderBottom: '1px solid #e2eae4' }}>
                                        <th style={{ padding: '12px 16px' }}>ID</th>
                                        <th style={{ padding: '12px 16px' }}>Patient</th>
                                        <th style={{ padding: '12px 16px' }}>Doctor</th>
                                        <th style={{ padding: '12px 16px' }}>Date & Time</th>
                                        <th style={{ padding: '12px 16px' }}>Reason</th>
                                        <th style={{ padding: '12px 16px' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allAppointments.map((appt) => (
                                        <tr key={appt.id} style={{ borderBottom: '1px solid #eef3f0' }}>
                                            <td style={{ padding: '12px 16px' }}>#{appt.id}</td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <strong>{appt.patient?.user?.name}</strong>
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <strong>{appt.doctor?.user?.name}</strong>
                                                <div style={{ fontSize: '11px', color: '#66807a' }}>{appt.doctor?.specialization?.name}</div>
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>
                                                {appt.appointmentDate} · {appt.appointmentTime}
                                            </td>
                                            <td style={{ padding: '12px 16px', maxWidth: '200px' }}>
                                                {appt.reason || '—'}
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <StatusBadge status={appt.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {/* Tab 5: Specializations */}
            {activeTab === 'specs' && (
                <section style={{ padding: 0 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
                        <div>
                            <div className="section-head">
                                <h2>Clinical Specializations</h2>
                                <button className="text-btn" onClick={loadSpecializations}>
                                    ↻ Refresh
                                </button>
                            </div>

                            {loadingSpecs ? (
                                <div style={{ padding: '20px', color: '#66807b' }}>Loading specializations...</div>
                            ) : specializations.length === 0 ? (
                                <div className="empty">No specializations found.</div>
                            ) : (
                                <div style={{ display: 'grid', gap: '10px' }}>
                                    {specializations.map((spec) => (
                                        <div
                                            key={spec.id}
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
                                                <strong style={{ fontSize: '15px', color: '#165f59' }}>{spec.name}</strong>
                                                {spec.description && (
                                                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#68827c' }}>
                                                        {spec.description}
                                                    </p>
                                                )}
                                            </div>

                                            <button
                                                className="text-btn"
                                                style={{ color: '#b54e44', fontSize: '12px' }}
                                                onClick={() => handleDeleteSpec(spec.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2eae4', height: 'fit-content' }}>
                            <h3 style={{ marginTop: 0, color: '#163d3a' }}>Add New Specialization</h3>
                            <form onSubmit={handleAddSpec} style={{ display: 'grid', gap: '12px' }}>
                                <label>
                                    Specialization Title
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Ophthalmology"
                                        value={newSpecName}
                                        onChange={(e) => setNewSpecName(e.target.value)}
                                    />
                                </label>

                                <label>
                                    Description (Optional)
                                    <textarea
                                        rows="3"
                                        placeholder="Scope of medical practice..."
                                        value={newSpecDesc}
                                        onChange={(e) => setNewSpecDesc(e.target.value)}
                                    />
                                </label>

                                <button className="btn full" type="submit" disabled={addingSpec} style={{ marginTop: '8px' }}>
                                    {addingSpec ? 'Saving Specialization...' : '+ Add Specialization'}
                                </button>
                            </form>
                        </div>
                    </div>
                </section>
            )}
        </main>
    );
}
