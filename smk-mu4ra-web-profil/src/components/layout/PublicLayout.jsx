/* PublicLayout — Wrapper untuk halaman publik (Navbar + content + Footer) */

import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

export default function PublicLayout({ children }) {
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.altKey && event.shiftKey && String(event.key || '').toLowerCase() === 'p') {
        event.preventDefault();
        navigate('/portal-admin/login');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        {children ?? <Outlet />}
      </main>
      <Footer />
    </div>
  );
}
