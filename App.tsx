import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { DataProvider } from './contexts/DataContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import { TaskModalProvider } from './components/TaskModal';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Today from './pages/Today';
import Upcoming from './pages/Upcoming';
import CalendarPage from './pages/CalendarPage';
import Important from './pages/Important';
import Completed from './pages/Completed';
import Categories from './pages/Categories';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Focus from './pages/Focus';
import Habits from './pages/Habits';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                element={
                  <ProtectedRoute>
                    <DataProvider>
                      <TaskModalProvider>
                        <AppLayout />
                      </TaskModalProvider>
                    </DataProvider>
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="today" element={<Today />} />
                <Route path="upcoming" element={<Upcoming />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="important" element={<Important />} />
                <Route path="completed" element={<Completed />} />
                <Route path="categories" element={<Categories />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="settings" element={<Settings />} />
                <Route path="focus" element={<Focus />} />
                <Route path="habits" element={<Habits />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
