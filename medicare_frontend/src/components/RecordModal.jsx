import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function RecordModal({ appointmentId, onClose }) {
    const [record, setRecord] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!appointmentId) return;
        setLoading(true);
        setError('');

        api.get(`/medical-records/appointment/${appointmentId}`)
            .then((data) => {
                setRecord(data);
            })
            .catch((err) => {
                setError(err.message || 'No medical record found for this appointment.');
            })
            .finally(() => {
                setLoading(false);
            });
    }, [appointmentId]);

    return (
        <div className="modal-backdrop">
            <div className="modal" style={{ maxWidth: '560px' }}>
                <button type="button" className="close" onClick={onClose}>
                    ×
                </button>

                <p className="eyebrow">CLINICAL SUMMARY</p>
                <h2>Medical Record</h2>
                <p>Appointment #{appointmentId}</p>

                {loading ? (
                    <div style={{ padding: '25px', textAlign: 'center', color: '#68827c' }}>
                        Loading clinical record...
                    </div>
                ) : error ? (
                    <div className="empty" style={{ padding: '25px 15px' }}>
                        <p style={{ margin: 0, color: '#884338' }}>{error}</p>
                    </div>
                ) : record ? (
                    <div className="record-details" style={{ display: 'grid', gap: '14px', fontSize: '13px' }}>
                        <div style={{ background: '#f4f8f5', padding: '12px', borderRadius: '8px' }}>
                            <span style={{ fontSize: '11px', color: '#55746e', fontWeight: 'bold' }}>CONSULTING DOCTOR</span>
                            <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#143d39' }}>
                                {record.doctor?.user?.name || 'Assigned Doctor'}
                            </div>
                            <div style={{ fontSize: '12px', color: '#66807a' }}>
                                {record.doctor?.specialization?.name || 'Specialist'} · Record date:{' '}
                                {record.createdAt ? new Date(record.createdAt).toLocaleDateString() : 'N/A'}
                            </div>
                        </div>

                        {record.diagnosis && (
                            <div>
                                <strong style={{ color: '#165f59' }}>Diagnosis:</strong>
                                <p style={{ margin: '4px 0 0', color: '#334e4a' }}>{record.diagnosis}</p>
                            </div>
                        )}

                        {record.symptoms && (
                            <div>
                                <strong style={{ color: '#165f59' }}>Observed Symptoms:</strong>
                                <p style={{ margin: '4px 0 0', color: '#334e4a' }}>{record.symptoms}</p>
                            </div>
                        )}

                        {record.prescription && (
                            <div style={{ background: '#fff9f0', border: '1px solid #fae1c5', padding: '10px 14px', borderRadius: '8px' }}>
                                <strong style={{ color: '#b26514' }}>Rx / Prescription:</strong>
                                <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap', color: '#3c3227', fontWeight: '500' }}>
                                    {record.prescription}
                                </p>
                            </div>
                        )}

                        {record.treatment && (
                            <div>
                                <strong style={{ color: '#165f59' }}>Treatment Plan:</strong>
                                <p style={{ margin: '4px 0 0', color: '#334e4a' }}>{record.treatment}</p>
                            </div>
                        )}

                        {record.doctorNotes && (
                            <div>
                                <strong style={{ color: '#165f59' }}>Doctor Advice & Notes:</strong>
                                <p style={{ margin: '4px 0 0', color: '#334e4a' }}>{record.doctorNotes}</p>
                            </div>
                        )}
                    </div>
                ) : null}

                <button className="btn" type="button" onClick={onClose} style={{ marginTop: '10px' }}>
                    Close Record
                </button>
            </div>
        </div>
    );
}
