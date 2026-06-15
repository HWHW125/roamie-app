import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import { AuthProvider } from "./features/auth/AuthProvider.jsx";
import RoamieApp from "./features/app/RoamieApp.jsx";

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RoamieApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
