import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export default function BookingModal({ doctor, onClose, onBooked, user, setScreen }) {
    const [availabilities, setAvailabilities] = useState([]);
    const [loadingAvail, setLoadingAvail] = useState(true);
    const [availError, setAvailError] = useState('');

    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [bookingError, setBookingError] = useState('');

    useEffect(() => {
        if (!doctor?.id) return;
        setLoadingAvail(true);
        setAvailError('');

        api.get(`/doctors/${doctor.id}/availability`)
            .then((data) => {
                setAvailabilities(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                setAvailError(err.message || 'Failed to load doctor availability schedule.');
            })
            .finally(() => {
                setLoadingAvail(false);
            });
    }, [doctor?.id]);

    const activeDays = Array.from(
        new Set(
            availabilities
                .filter((a) => a.active)
                .map((a) => a.dayOfWeek)
        )
    );

    const slotsForSelectedDate = React.useMemo(() => {
        if (!date) return [];
        const [year, month, day] = date.split('-').map(Number);
        const selectedDate = new Date(year, month - 1, day);
        const selectedDayOfWeek = DAY_NAMES[selectedDate.getDay()];

        const matchingSchedule = availabilities.filter(
            (a) => a.active && a.dayOfWeek === selectedDayOfWeek
        );

        if (!matchingSchedule.length) return [];

        const slots = [];
        matchingSchedule.forEach((sched) => {
            const startStr = sched.startTime.slice(0, 5);
            const endStr = sched.endTime.slice(0, 5);
            const duration = sched.slotDuration || 30;

            const [sH, sM] = startStr.split(':').map(Number);
            const [eH, eM] = endStr.split(':').map(Number);

            let currentMinutes = sH * 60 + sM;
            const endMinutes = eH * 60 + eM;

            while (currentMinutes + duration <= endMinutes) {
                const hh = String(Math.floor(currentMinutes / 60)).padStart(2, '0');
                const mm = String(currentMinutes % 60).padStart(2, '0');
                slots.push(`${hh}:${mm}:00`);
                currentMinutes += duration;
            }
        });

        return slots;
    }, [date, availabilities]);

    useEffect(() => {
        if (slotsForSelectedDate.length > 0) {
            setTime(slotsForSelectedDate[0]);
        } else {
            setTime('');
        }
    }, [slotsForSelectedDate]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user) {
            onClose();
            setScreen('login');
            return;
        }

        if (user.role !== 'PATIENT') {
            setBookingError('Only patients can book appointments. Please sign in as a patient.');
            return;
        }

        if (!date) {
            setBookingError('Please choose an appointment date.');
            return;
        }

        if (!time) {
            setBookingError('Please choose an available time slot.');
            return;
        }

        setSubmitting(true);
        setBookingError('');

        try {
            const result = await api.post('/appointments', {
                doctorId: doctor.id,
                appointmentDate: date,
                appointmentTime: time,
                reason,
            });
            onBooked(result);
        } catch (err) {
            setBookingError(err.message || 'Failed to book appointment.');
        } finally {
            setSubmitting(false);
        }
    };

    const todayStr = new Date().toISOString().slice(0, 10);

    return (
        <div className="modal-backdrop">
            <form className="modal" onSubmit={handleSubmit} style={{ maxWidth: '520px' }}>
                <button type="button" className="close" onClick={onClose}>
                    ×
                </button>

                <p className="eyebrow">BOOK A VISIT</p>
                <h2>{doctor.name}</h2>
                <p>
                    {doctor.specialization} · ₹{doctor.consultationFee ?? 500} consultation fee
                </p>

                {bookingError && <div className="error">{bookingError}</div>}
                {availError && <div className="error">{availError}</div>}

                {loadingAvail ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#68827c' }}>
                        Loading doctor availability...
                    </div>
                ) : availabilities.length === 0 ? (
                    <div className="empty" style={{ padding: '24px 16px' }}>
                        <p style={{ margin: 0 }}>
                            This doctor has no active availability hours posted right now. Please check back later or choose another specialist.
                        </p>
                    </div>
                ) : (
                    <>
                        <div style={{ background: '#eef5f2', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', color: '#2b5851' }}>
                            <strong>Consultation Days:</strong>{' '}
                            {activeDays.length ? activeDays.join(', ') : 'None active'}
                        </div>

                        <label>
                            Select Date
                            <input
                                type="date"
                                required
                                min={todayStr}
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </label>

                        {date && slotsForSelectedDate.length === 0 && (
                            <div style={{ color: '#a0483d', fontSize: '12px', marginTop: '-4px' }}>
                                Doctor is not available on this day of the week. Please select one of: {activeDays.join(', ')}.
                            </div>
                        )}

                        <label>
                            Available Time Slot
                            <select
                                required
                                value={time}
                                disabled={slotsForSelectedDate.length === 0}
                                onChange={(e) => setTime(e.target.value)}
                            >
                                {slotsForSelectedDate.length === 0 ? (
                                    <option value="">No slots for selected date</option>
                                ) : (
                                    slotsForSelectedDate.map((slot) => (
                                        <option key={slot} value={slot}>
                                            {slot.slice(0, 5)} (30 min visit)
                                        </option>
                                    ))
                                )}
                            </select>
                        </label>

                        <label>
                            Reason for Visit / Symptoms
                            <textarea
                                required
                                placeholder="Describe what you are experiencing or what you would like to discuss..."
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                        </label>

                        <button
                            className="btn full"
                            type="submit"
                            disabled={submitting || slotsForSelectedDate.length === 0}
                        >
                            {submitting ? 'Confirming with Doctor...' : 'Confirm Appointment'}
                        </button>
                    </>
                )}
            </form>
        </div>
    );
}
