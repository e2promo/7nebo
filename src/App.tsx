import { lazy, Suspense } from 'react';
import { Site } from './pages/Site';

const AdminApp = lazy(() => import('./admin/AdminApp'));
const MenuPage = lazy(() => import('./pages/MenuPage').then((m) => ({ default: m.MenuPage })));

export default function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : '';
  const isAdmin = path === '/admin';
  const isMenu = path === '/menu';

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

  if (isMenu) {
    return (
      <Suspense
        fallback={
          <div className="admin-boot">
            <span>7 НЕБО</span>
            <p>Загрузка меню…</p>
          </div>
        }
      >
        <MenuPage />
      </Suspense>
    );
  }

  return <Site />;
}
