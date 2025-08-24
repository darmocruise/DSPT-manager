import { useState } from 'react';
import { useAuth } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Label } from './ui/label';
import { Shield, User, Lock } from 'lucide-react';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const result = await login(username, password);
    if (result?.requiresMFA) {
      // MFA is required, the App component will handle showing MFA verification
      // Just keep the form visible until MFA is completed
    }
    
    setLoading(false);
  };

  const demoAccounts = [
    { username: 'admin', password: 'admin123', role: 'Admin', description: 'Full system access' },
    { username: 'editor', password: 'editor123', role: 'Editor', description: 'Can modify records' },
    { username: 'viewer', password: 'viewer123', role: 'Viewer', description: 'Read-only access' }
  ];

  const fillDemoAccount = (username, password) => {
    setUsername(username);
    setPassword(password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left side - Branding */}
        <div className="text-center lg:text-left space-y-6">
          <div className="flex items-center justify-center lg:justify-start space-x-3">
            <div className="p-3 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl shadow-lg">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">DSPT Manager</h1>
              <p className="text-gray-600">Data Security & Protection Toolkit</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Role-Based Access Control System
            </h2>
            <p className="text-gray-600 leading-relaxed">
              Manage NHS organization data security compliance records with 
              granular permission controls. Secure, efficient, and user-friendly 
              interface for healthcare data management.
            </p>
          </div>

          {/* Demo Accounts */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-gray-800">Demo Accounts</h3>
            <div className="grid gap-3">
              {demoAccounts.map((account) => (
                <div 
                  key={account.username}
                  className="flex items-center justify-between p-3 bg-white/70 backdrop-blur-sm rounded-lg border border-gray-200 hover:bg-white/90 transition-all duration-200"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      account.role === 'Admin' ? 'role-admin' :
                      account.role === 'Editor' ? 'role-editor' : 'role-viewer'
                    }`}>
                      {account.role}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{account.username}</p>
                      <p className="text-sm text-gray-500">{account.description}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fillDemoAccount(account.username, account.password)}
                    className="text-xs"
                  >
                    Use
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right side - Login Form */}
        <div className="w-full max-w-md mx-auto">
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader className="text-center space-y-2">
              <CardTitle className="text-2xl font-bold text-gray-900">
                Sign In
              </CardTitle>
              <p className="text-gray-600">
                Enter your credentials to access the system
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username" className="flex items-center space-x-2">
                    <User className="h-4 w-4" />
                    <span>Username</span>
                  </Label>
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    required
                    className="focus-ring"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="flex items-center space-x-2">
                    <Lock className="h-4 w-4" />
                    <span>Password</span>
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="focus-ring"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-2.5 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Signing in...</span>
                    </div>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;