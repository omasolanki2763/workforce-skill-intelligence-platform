import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/common/ErrorBoundary';

import AppShell from './components/layout/AppShell';

// Auth
import Login from './modules/auth/Login';
import Register from './modules/auth/Register';
import ProtectedRoute from './modules/auth/ProtectedRoute';
import AdminRoute from './modules/auth/AdminRoute';
import DeptHeadRoute from './modules/auth/DeptHeadRoute';

// Pages
import Home from './pages/Home';
import Analytics from './pages/Analytics';

// Users
import UserGrid from './modules/users/UserGrid';
import ViewUser from './modules/users/ViewUser';
import EditUser from './modules/users/EditUser';

// Master Data
import DepartmentMaster from './modules/master-data/DepartmentMaster';
import EmployeeMaster from './modules/master-data/EmployeeMaster';
import RoleMaster from './modules/master-data/RoleMaster';
import GoalMaster from './modules/master-data/GoalMaster';
import AuthorityManagement from './modules/master-data/AuthorityManagement';
import JobManagement from './modules/master-data/JobManagement';
import JobsDeptsRolesSuperintendence from './modules/master-data/JobsDeptsRolesSuperintendence';
import ComplianceDashboard from './modules/master-data/ComplianceDashboard';
import RolePermissions from './modules/master-data/RolePermissions';
import EmployeeOverrides from './modules/master-data/EmployeeOverrides';

// Fitness Matching
import FitnessTfidf from './modules/fitness-matching/FitnessTfidf';
import FitnessAllocationOptimization from './modules/fitness-matching/FitnessAllocationOptimization';
import InterviewCalendarView from './modules/fitness-matching/InterviewCalendarView';
import InterviewTimelineView from './modules/fitness-matching/InterviewTimelineView';
import InterviewViewDetails from './modules/fitness-matching/InterviewViewDetails';
import MeritViewDetails from './modules/fitness-matching/MeritViewDetails';

// Dept Head
import DeptHeadControll from './modules/fitness-matching/DeptHeadControll';

// Skill Gap
import SkillCrud from './modules/skill-gap/SkillCrud';
import SkillFrameworkEditor from './modules/skill-gap/SkillFrameworkEditor';
import SkillGapDashboard from './modules/skill-gap/SkillGapDashboard';
import SelfAssessment from './modules/skill-gap/SelfAssessment';

// Job Prediction
import JobPrediction from './modules/job-prediction/JobPrediction';

function App() {
  return (
    <div className="min-h-screen">
      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{ top: 20, right: 20 }}
        toastOptions={{
          duration: 3500,
          style: {
            background: '#1f2937',
            color: '#fff',
            borderRadius: '12px',
            padding: '14px 18px',
            fontSize: '13px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
            maxWidth: '380px',
          },
          success: {
            duration: 2500,
            iconTheme: { primary: '#10b981', secondary: '#fff' },
          },
          error: {
            duration: 4000,
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
      />

      <Routes>
        {/* Public */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<ErrorBoundary><Login /></ErrorBoundary>} />
        <Route path="/register" element={<ErrorBoundary><Register /></ErrorBoundary>} />

        {/* Protected — any authenticated user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<AppShell><Home /></AppShell>} />
        </Route>

        {/* Admin-only */}
        <Route element={<AdminRoute />}>
          {/* Users */}
          <Route path="/grid" element={<AppShell><UserGrid /></AppShell>} />
          <Route path="/grid/view/:id" element={<AppShell><ViewUser /></AppShell>} />
          <Route path="/grid/edit/:id" element={<AppShell><EditUser /></AppShell>} />

          {/* Analytics */}
          <Route path="/analytics" element={<AppShell><Analytics /></AppShell>} />

          {/* Jobs */}
          <Route path="/jobs" element={<AppShell><JobsDeptsRolesSuperintendence /></AppShell>} />
          <Route path="/job-management" element={<AppShell><JobManagement /></AppShell>} />

          {/* Master Data */}
          <Route path="/master/departments" element={<AppShell><DepartmentMaster /></AppShell>} />
          <Route path="/master/employees" element={<AppShell><EmployeeMaster /></AppShell>} />
          <Route path="/master/roles" element={<AppShell><RoleMaster /></AppShell>} />
          <Route path="/master/goals" element={<AppShell><GoalMaster /></AppShell>} />
          <Route path="/master/authority" element={<AppShell><AuthorityManagement /></AppShell>} />

          {/* Compliance & Permissions */}
          <Route path="/compliance" element={<AppShell><ComplianceDashboard /></AppShell>} />
          <Route path="/permissions/roles" element={<AppShell><RolePermissions /></AppShell>} />
          <Route path="/permissions/overrides" element={<AppShell><EmployeeOverrides /></AppShell>} />

          {/* Skill Gap */}
          <Route path="/skills" element={<AppShell><SkillCrud /></AppShell>} />
          <Route path="/skill-frameworks" element={<AppShell><SkillFrameworkEditor /></AppShell>} />
          <Route path="/skill-gap" element={<AppShell><SkillGapDashboard /></AppShell>} />
          <Route path="/job-prediction" element={<AppShell><JobPrediction /></AppShell>} />

          {/* Fitness Matching */}
          <Route path="/fitness-tfidf" element={<AppShell><FitnessTfidf /></AppShell>} />
          <Route path="/fitness-allocation" element={<AppShell><FitnessAllocationOptimization /></AppShell>} />
          <Route path="/interviews/calendar" element={<AppShell><InterviewCalendarView /></AppShell>} />
          <Route path="/interviews/timeline" element={<AppShell><InterviewTimelineView /></AppShell>} />
          <Route path="/interviews/:id" element={<AppShell><InterviewViewDetails /></AppShell>} />
          <Route path="/merits/:id" element={<AppShell><MeritViewDetails /></AppShell>} />
        </Route>

        {/* Dept Head */}
        <Route element={<DeptHeadRoute />}>
          <Route path="/dept-head-control" element={<AppShell><DeptHeadControll /></AppShell>} />
        </Route>

        {/* Self-assessment — any authenticated user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/self-assessment" element={<AppShell><SelfAssessment /></AppShell>} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}

export default App;
