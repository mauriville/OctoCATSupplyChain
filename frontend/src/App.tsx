import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import type { User } from './types';
import { api } from './api';
import { PurchaseOrderListPage } from './pages/PurchaseOrderListPage';
import { PurchaseOrderFormPage } from './pages/PurchaseOrderFormPage';
import { PurchaseOrderDetailPage } from './pages/PurchaseOrderDetailPage';
import './App.css';

interface UserContextValue {
  activeUser: User | null;
  setActiveUser: (u: User) => void;
  users: User[];
}

const UserContext = createContext<UserContextValue>({
  activeUser: null,
  setActiveUser: () => {},
  users: [],
});

export function useActiveUser() {
  return useContext(UserContext);
}

function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [activeUser, setActiveUser] = useState<User | null>(null);

  useEffect(() => {
    api.getUsers().then((us) => {
      setUsers(us);
      if (us.length > 0) setActiveUser(us[0]);
    });
  }, []);

  return (
    <UserContext.Provider value={{ activeUser, setActiveUser, users }}>
      {children}
    </UserContext.Provider>
  );
}

function TopBar() {
  const { activeUser, setActiveUser, users } = useActiveUser();

  return (
    <header className="top-bar">
      <Link to="/" className="brand">
        🐙 OctoCAT Supply Chain
      </Link>
      <div className="user-switcher">
        <label htmlFor="user-select">Acting as:</label>
        <select
          id="user-select"
          value={activeUser?.id ?? ''}
          onChange={(e) => {
            const u = users.find((u) => u.id === e.target.value);
            if (u) setActiveUser(u);
          }}
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.role})
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <TopBar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<PurchaseOrderListPage />} />
            <Route path="/new" element={<PurchaseOrderFormPage />} />
            <Route path="/purchase-orders/:id" element={<PurchaseOrderDetailPage />} />
            <Route path="/purchase-orders/:id/edit" element={<PurchaseOrderFormPage />} />
          </Routes>
        </main>
      </UserProvider>
    </BrowserRouter>
  );
}
