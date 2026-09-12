export default function DoctorCard({ doctor, onBook }) {
    const initials = doctor.name
        ? doctor.name.replace(/^Dr\.\s*/i, '').split(' ').map(n => n[0]).slice(0, 2).join('')
        : 'MD';

    return (
        <article className="doctor-card">
            <div className="avatar">{initials}</div>
            <div className="doctor-main">
                <p className="eyebrow">{doctor.specialization || 'General Care'}</p>
                <h3>{doctor.name}</h3>
                <p>{doctor.qualification || 'Verified Healthcare Specialist'}</p>
                <div className="doctor-meta">
                    <span>✦ {doctor.experience || 0} years experience</span>
                    <span>⌖ {doctor.location || 'Main Hospital & Online'}</span>
                </div>
                {doctor.about && (
                    <p style={{ marginTop: '8px', fontSize: '13px', color: '#526e68', fontStyle: 'italic' }}>
                        "{doctor.about}"
                    </p>
                )}
            </div>
            <div className="doctor-action">
                <strong>₹{doctor.consultationFee !== undefined && doctor.consultationFee !== null ? doctor.consultationFee : 500}</strong>
                <small>consultation fee</small>
                <button className="btn btn-outline" onClick={() => onBook(doctor)}>
                    Book visit
                </button>
            </div>
        </article>
    );
}

