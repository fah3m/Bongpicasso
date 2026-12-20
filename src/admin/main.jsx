import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/yatra-one';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '../index.css';
import AdminApp from './AdminApp.jsx';

createRoot(document.getElementById('admin-root')).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>
);
