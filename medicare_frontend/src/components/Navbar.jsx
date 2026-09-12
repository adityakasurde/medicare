import React from 'react';

export default function Navbar({ screen, setScreen, user, onLogout }) {
    const initials = user?.name
        ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('')
        : 'U';

    return (
        <header className="topbar">
            <button className="brand" onClick={() => setScreen('home')}>
                <i>+</i>
                <span>
                    Medi<span>Care</span>
                </span>
            </button>

            <nav>
                <button
                    className={screen === 'find' ? 'text-btn active-nav' : 'text-btn'}
                    onClick={() => setScreen('find')}
                >
                    Find doctors
                </button>

                <button
                    className={screen === 'how' ? 'text-btn active-nav' : 'text-btn'}
                    onClick={() => setScreen('how')}
                >
                    How it works
                </button>

                {user ? (
                    <>
                        <button
                            className="btn small btn-outline"
                            onClick={() => setScreen('dashboard')}
                            title="Go to dashboard"
                        >
                            {user.role === 'ADMIN'
                                ? 'Admin Panel'
                                : user.role === 'DOCTOR'
                                ? 'Doctor Portal'
                                : 'My Health Portal'}
                        </button>

                        <button
                            className="profile"
                            onClick={() => setScreen('dashboard')}
                            title={`${user.name} (${user.role})`}
                        >
                            {initials}
                        </button>

                        <button className="text-btn" onClick={onLogout}>
                            Sign out
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            className="text-btn"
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
    );
}
