import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import User from './components/User.jsx'
import Tasks from './components/Tasks.jsx'
import TaskDetails from './components/TaskDetails.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AppLayout from './layout/applayout.jsx'
import PublicLayout from './layout/publiclayout.jsx'
import Login from './pages/login.jsx'
import Register from './pages/register.jsx'
import Workspaces from './pages/Workspaces.jsx'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/tasks" replace />} />
          <Route path="user" element={<User />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="tasks/:taskId" element={<TaskDetails />} />
          <Route path="workspaces" element={<Workspaces />} />
        </Route>
      </Route>
    </Routes>
  </BrowserRouter>
)