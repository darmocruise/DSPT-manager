import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { 
  Shield, 
  Smartphone, 
  Key, 
  Copy, 
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MFASetup = ({ onClose, onMFAEnabled }) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1); // 1: Info, 2: Setup, 3: Verify, 4: Backup Codes
  const [loading, setLoading] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);

  const startSetup = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/mfa/setup`);
      setSetupData(response.data);
      setStep(2);
    } catch (error) {
      console.error('Error setting up MFA:', error);
      toast.error('Failed to setup MFA');
    } finally {
      setLoading(false);
    }
  };

  const verifySetup = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/auth/mfa/verify-setup`, {
        mfa_token: verificationCode
      });
      
      setBackupCodes(setupData.backup_codes);
      setStep(4);
      toast.success('MFA enabled successfully!');
      
      if (onMFAEnabled) {
        onMFAEnabled();
      }
    } catch (error) {
      console.error('Error verifying MFA setup:', error);
      toast.error('Invalid verification code. Please try again.');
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

  const handleComplete = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="h-6 w-6 text-blue-600" />
              <span>Setup Multi-Factor Authentication</span>
              <Badge variant="outline" className="ml-auto">Step {step} of 4</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* Step 1: Information */}
            {step === 1 && (
              <div className="space-y-6">
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    Multi-Factor Authentication adds an extra layer of security to your account.
                    You'll need an authenticator app on your phone to generate verification codes.
                  </AlertDescription>
                </Alert>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">What you'll need:</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Smartphone className="h-5 w-5 text-blue-600" />
                        <span className="text-sm">A smartphone with an authenticator app</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Key className="h-5 w-5 text-green-600" />
                        <span className="text-sm">Access to your current account</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Recommended Apps:</h3>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>• Google Authenticator</div>
                      <div>• Microsoft Authenticator</div>
                      <div>• Authy</div>
                      <div>• 1Password</div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3">
                  <Button variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button onClick={startSetup} disabled={loading}>
                    {loading ? (
                      <div className="flex items-center space-x-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Setting up...</span>
                      </div>
                    ) : (
                      'Start Setup'
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: QR Code and Manual Entry */}
            {step === 2 && setupData && (
              <div className="space-y-6">
                <Alert>
                  <Smartphone className="h-4 w-4" />
                  <AlertDescription>
                    Scan the QR code with your authenticator app, or enter the secret key manually.
                  </AlertDescription>
                </Alert>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="text-center">
                      <h3 className="font-semibold mb-4">Scan QR Code</h3>
                      <div className="bg-white p-4 rounded-lg border-2 border-dashed border-gray-300 inline-block">
                        <img 
                          src={setupData.qr_code} 
                          alt="MFA QR Code"
                          className="w-48 h-48"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold">Manual Entry</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium">Account</Label>
                        <div className="flex items-center space-x-2 mt-1">
                          <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded">
                            {user.username}
                          </code>
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Secret Key</Label>
                        <div className="flex items-center space-x-2 mt-1">
                          <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded break-all">
                            {setupData.secret}
                          </code>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard.writeText(setupData.secret);
                              toast.success('Secret copied to clipboard');
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button onClick={() => setStep(3)}>
                    I've Added the Account
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Verification */}
            {step === 3 && (
              <div className="space-y-6">
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Enter the 6-digit code from your authenticator app to verify the setup.
                  </AlertDescription>
                </Alert>

                <div className="max-w-sm mx-auto space-y-4">
                  <div>
                    <Label htmlFor="verification-code" className="text-sm font-medium">
                      Verification Code
                    </Label>
                    <Input
                      id="verification-code"
                      type="text"
                      maxLength={6}
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/, ''))}
                      placeholder="000000"
                      className="text-center text-2xl tracking-widest mt-2"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button 
                    onClick={verifySetup} 
                    disabled={loading || verificationCode.length !== 6}
                  >
                    {loading ? (
                      <div className="flex items-center space-x-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Verifying...</span>
                      </div>
                    ) : (
                      'Verify & Enable MFA'
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Backup Codes */}
            {step === 4 && (
              <div className="space-y-6">
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Important:</strong> Save these backup codes in a secure location. 
                    You can use them to access your account if you lose your authenticator device.
                    Each code can only be used once.
                  </AlertDescription>
                </Alert>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">Backup Codes</h3>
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

                <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <div>
                      <h3 className="font-semibold text-green-800">MFA Successfully Enabled!</h3>
                      <p className="text-sm text-green-700 mt-1">
                        Your account is now protected with multi-factor authentication.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleComplete} className="bg-green-600 hover:bg-green-700">
                    Complete Setup
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MFASetup;