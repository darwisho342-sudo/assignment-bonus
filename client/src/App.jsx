import { Link, Route, Routes } from 'react-router';
import TasksPage from './pages/TasksPage.jsx';
import CoursePage from './pages/CoursePage.jsx';

export default function App() {
  return (
    <>
      <header className="site-header">
        <nav className="shell">
          <Link className="brand" to="/">Study Tracker</Link>
          <Link to="/">All tasks</Link>
        </nav>
      </header>
      <main className="shell">
        <Routes>
          <Route path="/" element={<TasksPage />} />
          <Route path="/courses/:id" element={<CoursePage />} />
          <Route path="*" element={<h1>Page not found</h1>} />
        </Routes>
      </main>
    </>
  );
}
