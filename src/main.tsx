import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { installExitGuard } from './lib/exitGuard'

// Must run before the router mounts so its popstate listener is registered first. Not installed on admin URLs.
if (!window.location.pathname.startsWith('/admin')) installExitGuard()
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>,
)
