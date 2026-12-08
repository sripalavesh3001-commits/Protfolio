import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth'
import Layout from './Layout'
import { resources } from './resources'
import { UiProvider } from './ui'
import AnalyticsPage from './pages/AnalyticsPage'
import FeedbackPage from './pages/FeedbackPage'
import ContactAdmin from './pages/ContactAdmin'
import Login from './pages/Login'
import Messages from './pages/Messages'
import Overview from './pages/Overview'
import ResourcePage from './pages/ResourcePage'
import ResumeAdmin from './pages/ResumeAdmin'
import SettingsPage from './pages/SettingsPage'

/** Separate chunk, loaded only on /admin/*. Every route except /admin/login requires a valid session. */
export default function AdminApp() {
  return (
    <AuthProvider><UiProvider>
      <Routes>
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin/dashboard" element={<Layout />}>
          <Route index element={<Overview />} />
          <Route path="skills" element={<ResourcePage config={resources.skills} />} />
          <Route path="projects" element={<ResourcePage config={resources.projects} />} />
          <Route path="experience" element={<ResourcePage config={resources.experiences} />} />
          <Route path="certifications" element={<ResourcePage config={resources.certifications} />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="resume" element={<ResumeAdmin />} />
          <Route path="contact" element={<ContactAdmin />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </UiProvider></AuthProvider>
  )
}
