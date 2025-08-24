import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { 
  Shield, 
  ShieldCheck, 
  ShieldX, 
  Key, 
  RefreshCw,
  Copy,
  Download,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import MFASetup from './MFASetup';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MFAManagement = () => {
  const { user } = useAuth();
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [backupCodes, setBackupCodes] = useState([]);
  const [showBackupCodes, setShowBackupCodes] = useState(false);

  useEffect(() => {
    // Get current MFA status from user object
    setMfaEnabled(user?.mfa_enabled || false);
  }, [user]);

  const loadBackupCodes = async () => {
    if (!mfaEnabled) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${API}/auth/mfa/backup-codes`);
      setBackupCodes(response.data.backup_codes);
      setShowBackupCodes(true);
    } catch (error) {
      console.error('Error loading backup codes:', error);
      toast.error('Failed to load backup codes');
    } finally {
      setLoading(false);
    }
  };

  const regenerateBackupCodes = async () => {
    if (!window.confirm('Are you sure you want to generate new backup codes? This will invalidate all existing backup codes.')) {
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/mfa/regenerate-backup-codes`);
      setBackupCodes(response.data.backup_codes);
      setShowBackupCodes(true);
      toast.success('New backup codes generated');
    } catch (error) {
      console.error('Error regenerating backup codes:', error);
      toast.error('Failed to regenerate backup codes');
    } finally {
      setLoading(false);
    }
  };

  const disableMFA = async () => {
    if (!window.confirm('Are you sure you want to disable Multi-Factor Authentication? This will make your account less secure.')) {
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/auth/mfa/disable`);
      setMfaEnabled(false);
      setBackupCodes([]);
      setShowBackupCodes(false);
      toast.success('MFA disabled successfully');
      
      // Reload page to update user session
      window.location.reload();
    } catch (error) {
      console.error('Error disabling MFA:', error);
      toast.error('Failed to disable MFA');
    } finally {
      setLoading(false);
    }
  };

  const copyBackupCodes = () => {
    const codesText = backupCodes.join('\n');
    navigator.clipboard.writeText(codesText);
    toast.success('Backup codes copied to clipboard');
  };

  const downloadBackupCodes = () => {
    const codesText = `DSPT Manager - MFA Backup Codes\nGenerated: ${new Date().toLocaleString()}\n\n${backupCodes.join('\n')}\n\nKeep these codes safe and secure. Each code can only be used once.`;
    const blob = new Blob([codesText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dspt-mfa-backup-codes-${user.username}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Backup codes downloaded');
  };

  const handleMFAEnabled = () => {
    setMfaEnabled(true);
    setShowSetup(false);
    // Reload page to update user session
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Multi-Factor Authentication</h2>
        <p className="text-gray-600">
          Secure your account with an additional layer of protection
        </p>
      </div>

      {/* MFA Status Card */}
      <Card className="stats-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {mfaEnabled ? (
                <ShieldCheck className="h-6 w-6 text-green-600" />
              ) : (
                <ShieldX className="h-6 w-6 text-red-600" />
              )}
              <span>MFA Status</span>
            </div>
            <Badge 
              className={mfaEnabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
            >
              {mfaEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {mfaEnabled ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Your account is protected with multi-factor authentication. 
                You'll need to provide a verification code when signing in.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Your account is not protected with multi-factor authentication. 
                We strongly recommend enabling MFA to secure your account.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex space-x-3">
            {mfaEnabled ? (
              <>
                <Button
                  variant="outline"
                  onClick={loadBackupCodes}
                  disabled={loading}
                >
                  <Key className="h-4 w-4 mr-2" />
                  View Backup Codes
                </Button>
                <Button
                  variant="outline"
                  onClick={disableMFA}
                  disabled={loading}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ShieldX className="h-4 w-4 mr-2" />
                  )}
                  Disable MFA
                </Button>
              </>
            ) : (
              <Button
                onClick={() => setShowSetup(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                <Shield className="h-4 w-4 mr-2" />
                Enable MFA
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Backup Codes Card */}
      {showBackupCodes && backupCodes.length > 0 && (
        <Card className="stats-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Key className="h-6 w-6 text-orange-600" />
                <span>Backup Codes</span>
              </div>
              <Badge variant="outline">
                {backupCodes.length} remaining
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                These backup codes can be used to access your account if you lose your authenticator device. 
                Each code can only be used once. Store them in a secure location.
              </AlertDescription>
            </Alert>

            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">Your Backup Codes</h3>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" onClick={copyBackupCodes}>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                  <Button variant="outline" size="sm" onClick={downloadBackupCodes}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                {backupCodes.map((code, index) => (
                  <div key={index} className="bg-white px-3 py-2 rounded border">
                    {code}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <Button
                variant="outline"
                onClick={regenerateBackupCodes}
                disabled={loading}
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Generate New Codes
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowBackupCodes(false)}
              >
                Hide Codes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Security Tips */}
      <Card className="stats-card">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="h-6 w-6 text-blue-600" />
            <span>Security Tips</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex items-start space-x-2">
              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>Use a dedicated authenticator app like Google Authenticator or Authy</span>
            </div>
            <div className="flex items-start space-x-2">
              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>Keep your backup codes in a secure, offline location</span>
            </div>
            <div className="flex items-start space-x-2">
              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>Never share your authenticator codes or backup codes with anyone</span>
            </div>
            <div className="flex items-start space-x-2">
              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>If you lose your device, use a backup code and set up MFA again</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* MFA Setup Modal */}
      {showSetup && (
        <MFASetup
          onClose={() => setShowSetup(false)}
          onMFAEnabled={handleMFAEnabled}
        />
      )}
    </div>
  );
};

export default MFAManagement;