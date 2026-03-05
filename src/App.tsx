import { Routes, Route } from 'react-router-dom';
import { AppProvider, AuthProvider } from './contexts';
import { MainPage } from './pages/MainPage';
import { SettingsPage } from './pages/SettingsPage';
import { MiniWindow } from './pages/MiniWindow';
import { SplashPage } from './pages/SplashPage';
import { ScreenshotPage } from './pages/ScreenshotPage';
import { PermissionRequestPage } from './pages/PermissionRequest';

function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <Routes>
          <Route path="/" element={<MainPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/mini" element={<MiniWindow />} />
          <Route path="/splash" element={<SplashPage />} />
          <Route path="/screenshot" element={<ScreenshotPage />} />
          <Route path="/permission" element={<PermissionRequestPage />} />
        </Routes>
      </AppProvider>
    </AuthProvider>
  );
}

export default App;
