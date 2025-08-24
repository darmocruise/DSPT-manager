import { useState } from 'react';
import { useAuth } from '../App';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { 
  Shield, 
  Smartphone, 
  Key,
  ArrowLeft,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

const MFAVerification = ({ username, password, onSuccess, onBack }) => {
  const [mfaCode, setMfaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const { login } = useAuth();

  const handleVerify = async () => {
    if (!mfaCode || (mfaCode.length !== 6 && !useBackupCode)) {
      toast.error(`Please enter a valid ${useBackupCode ? 'backup code' : '6-digit verification code'}`);
      return;
    }

    setLoading(true);
    try {
      const success = await login(username, password, mfaCode);
      if (success && onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('MFA verification error:', error);
      // Error handling is done in the login function
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleVerify();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
          <CardHeader className="text-center space-y-2">
            <div className="flex items-center justify-center space-x-2">
              <Shield className="h-8 w-8 text-blue-600" />
              <CardTitle className="text-2xl font-bold text-gray-900">
                Verify Your Identity
              </CardTitle>
            </div>
            <p className="text-gray-600">
              Enter the verification code from your authenticator app
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <Alert>
              <Smartphone className="h-4 w-4" />
              <AlertDescription>
                {useBackupCode 
                  ? "Enter one of your backup codes to sign in."
                  : "Open your authenticator app and enter the 6-digit code."
                }
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div>
                <Label htmlFor="mfa-code" className="flex items-center space-x-2">
                  {useBackupCode ? (
                    <>
                      <Key className="h-4 w-4" />
                      <span>Backup Code</span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="h-4 w-4" />
                      <span>Verification Code</span>
                    </>
                  )}
                </Label>
                <Input
                  id="mfa-code"
                  type="text"
                  value={mfaCode}
                  onChange={(e) => {
                    const value = useBackupCode 
                      ? e.target.value.toUpperCase()
                      : e.target.value.replace(/\D/, '');
                    setMfaCode(value);
                  }}
                  onKeyPress={handleKeyPress}
                  placeholder={useBackupCode ? "XXXX-XXXX" : "000000"}
                  maxLength={useBackupCode ? 9 : 6}
                  className={`text-center text-xl tracking-widest focus-ring ${
                    useBackupCode ? 'font-mono' : ''
                  }`}
                  autoComplete="off"
                  autoFocus
                />
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setUseBackupCode(!useBackupCode);
                    setMfaCode('');
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700 underline"
                >
                  {useBackupCode 
                    ? "Use authenticator app instead" 
                    : "Use backup code instead"
                  }
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <Button
                onClick={handleVerify}
                disabled={loading || !mfaCode || (mfaCode.length !== 6 && !useBackupCode)}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-2.5 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Verifying...</span>
                  </div>
                ) : (
                  'Verify & Sign In'
                )}
              </Button>

              <Button
                variant="outline"
                onClick={onBack}
                className="w-full"
                disabled={loading}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Login
              </Button>
            </div>

            <div className="text-center text-sm text-gray-500">
              <p>Having trouble? Contact your system administrator.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MFAVerification;