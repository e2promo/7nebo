import { lazy, Suspense } from 'react';
import { Site } from './pages/Site';

const AdminApp = lazy(() => import('./admin/AdminApp'));

export default function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : '';
  const isAdmin = path === '/admin';

  if (isAdmin) {
    return (
      <Suspense
        fallback={
          <div className="admin-boot">
            <span>7 НЕБО</span>
            <p>Загрузка панели управления…</p>
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    );
  }
  return <Site />;
}
