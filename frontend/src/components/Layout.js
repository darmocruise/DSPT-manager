import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { Button } from './ui/button';
import { 
  Shield, 
  Home, 
  Database, 
  Plus, 
  LogOut, 
  User,
  Menu,
  X,
  Settings
} from 'lucide-react';
import { useState } from 'react';
import MFAManagement from './MFAManagement';

const Layout = () => {
  const { user, logout, isAdmin, isEditor } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showMFASettings, setShowMFASettings] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/', icon: Home, current: location.pathname === '/' },
    { name: 'DSPT Records', href: '/records', icon: Database, current: location.pathname === '/records' },
  ];

  if (isEditor) {
    navigation.push({
      name: 'Create Record',
      href: '/create',
      icon: Plus,
      current: location.pathname === '/create'
    });
  }

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Top Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            {/* Logo and primary nav */}
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg shadow-lg">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">DSPT Manager</h1>
                  <p className="text-xs text-gray-500">Data Security & Protection Toolkit</p>
                </div>
              </div>

              {/* Desktop navigation */}
              <div className="hidden md:ml-10 md:flex md:space-x-1">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        item.current
                          ? 'bg-blue-100 text-blue-700 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* User menu and mobile menu button */}
            <div className="flex items-center space-x-4">
              {/* User info */}
              <div className="hidden md:flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    user?.role === 'admin' ? 'role-admin' :
                    user?.role === 'editor' ? 'role-editor' : 'role-viewer'
                  }`}>
                    {user?.role?.toUpperCase()}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{user?.full_name}</p>
                    <p className="text-xs text-gray-500">
                      @{user?.username}
                      {user?.mfa_enabled && (
                        <span className="ml-2 text-green-600">🛡️ MFA</span>
                      )}
                    </p>
                  </div>
                </div>

                <Button
                  onClick={() => setShowMFASettings(true)}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
                >
                  <Settings className="h-4 w-4" />
                  <span>Security</span>
                </Button>

                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </Button>
              </div>

              {/* Mobile menu button */}
              <div className="md:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <Menu className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-4 py-3 space-y-3">
              {/* Mobile navigation */}
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-base font-medium transition-all duration-200 ${
                      item.current
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}

              {/* Mobile user info */}
              <div className="border-t border-gray-200 pt-3 mt-3">
                <div className="flex items-center space-x-3 px-3 py-2">
                  <User className="h-8 w-8 text-gray-400" />
                  <div className="flex-1">
                    <p className="text-base font-medium text-gray-900">{user?.full_name}</p>
                    <p className="text-sm text-gray-500">
                      @{user?.username}
                      {user?.mfa_enabled && (
                        <span className="ml-2 text-green-600">🛡️ MFA</span>
                      )}
                    </p>
                    <div className={`inline-block px-2 py-1 rounded text-xs font-medium mt-1 ${
                      user?.role === 'admin' ? 'role-admin' :
                      user?.role === 'editor' ? 'role-editor' : 'role-viewer'
                    }`}>
                      {user?.role?.toUpperCase()}
                    </div>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    setShowMFASettings(true);
                    setMobileMenuOpen(false);
                  }}
                  variant="outline"
                  className="w-full mx-3 mt-2 flex items-center justify-center space-x-2"
                >
                  <Settings className="h-4 w-4" />
                  <span>Security Settings</span>
                </Button>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="w-full mx-3 mt-2 flex items-center justify-center space-x-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="fade-in">
          {showMFASettings ? (
            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowMFASettings(false)}
                >
                  ← Back
                </Button>
                <h1 className="text-2xl font-bold text-gray-900">Security Settings</h1>
              </div>
              <MFAManagement />
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </main>
    </div>
  );
};

export default Layout;