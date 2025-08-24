import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { 
  ArrowLeft, 
  Save, 
  Plus,
  Building,
  Hash,
  Calendar,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CreateRecord = () => {
  const navigate = useNavigate();
  const { isEditor } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    organisation_name: '',
    status: '',
    date_of_publication: '',
    primary_sector: '',
    integrated_care_board: ''
  });

  // Redirect if user doesn't have permission
  if (!isEditor) {
    navigate('/records');
    return null;
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/dspt`, formData);
      toast.success('Record created successfully');
      navigate(`/records/${response.data.id}`);
    } catch (error) {
      console.error('Error creating record:', error);
      const message = error.response?.data?.detail || 'Failed to create record';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const statusOptions = [
    '2024-25 (version 7) - Standards met',
    '2024-25 (version 7) - Standards exceeded',
    '2024-25 (version 7) - Standards not met',
    '2023-24 (version 6) - Standards met',
    '2023-24 (version 6) - Standards exceeded',
    '2023-24 (version 6) - Standards not met',
    '2022-23 (version 5) - Standards met',
    '2022-23 (version 5) - Standards exceeded',
    '2022-23 (version 5) - Standards not met',
    '2021-22 (version 4) - Standards met',
    '2021-22 (version 4) - Standards exceeded',
    '2021-22 (version 4) - Standards not met'
  ];

  const sectorOptions = [
    'No Sector Identified',
    'Hospital',
    'GP Practice',
    'Mental Health Trust',
    'Community Health Service',
    'Ambulance Trust',
    'Other (including charities and NHS business partners)',
    'Social Care Provider',
    'Specialist Service Provider'
  ];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link to="/records">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create New Record</h1>
          <p className="text-gray-600 mt-1">
            Add a new DSPT compliance record to the system
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Organization Information */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building className="h-5 w-5 text-blue-600" />
                <span>Organization Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="form-group">
                <Label htmlFor="organisation_name" className="form-label">
                  Organization Name *
                </Label>
                <Input
                  id="organisation_name"
                  type="text"
                  value={formData.organisation_name}
                  onChange={(e) => handleInputChange('organisation_name', e.target.value)}
                  placeholder="Enter organization name"
                  required
                  className="form-input focus-ring"
                />
              </div>

              <div className="form-group">
                <Label htmlFor="code" className="form-label">
                  Organization Code *
                </Label>
                <Input
                  id="code"
                  type="text"
                  value={formData.code}
                  onChange={(e) => handleInputChange('code', e.target.value)}
                  placeholder="Enter organization code (e.g., 00L, RR8)"
                  required
                  className="form-input focus-ring"
                />
              </div>

              <div className="form-group">
                <Label htmlFor="primary_sector" className="form-label">
                  Primary Sector *
                </Label>
                <Select value={formData.primary_sector} onValueChange={(value) => handleInputChange('primary_sector', value)}>
                  <SelectTrigger className="focus-ring">
                    <SelectValue placeholder="Select primary sector" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectorOptions.map((sector) => (
                      <SelectItem key={sector} value={sector}>
                        {sector}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="form-group">
                <Label htmlFor="integrated_care_board" className="form-label">
                  Integrated Care Board
                </Label>
                <Input
                  id="integrated_care_board"
                  type="text"
                  value={formData.integrated_care_board}
                  onChange={(e) => handleInputChange('integrated_care_board', e.target.value)}
                  placeholder="Enter integrated care board (optional)"
                  className="form-input focus-ring"
                />
              </div>
            </CardContent>
          </Card>

          {/* Compliance Information */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5 text-green-600" />
                <span>Compliance Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="form-group">
                <Label htmlFor="status" className="form-label">
                  DSPT Status *
                </Label>
                <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                  <SelectTrigger className="focus-ring">
                    <SelectValue placeholder="Select DSPT status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="form-group">
                <Label htmlFor="date_of_publication" className="form-label">
                  Date of Publication *
                </Label>
                <Input
                  id="date_of_publication"
                  type="date"
                  value={formData.date_of_publication}
                  onChange={(e) => handleInputChange('date_of_publication', e.target.value)}
                  required
                  className="form-input focus-ring"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Form Actions */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Creating...</span>
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Create Record
                  </>
                )}
              </Button>

              <Link to="/records" className="block">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Form Help */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle>Guidelines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-gray-600">
              <div>
                <p className="font-medium text-gray-800 mb-2">Required Fields</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>Organization Name</li>
                  <li>Organization Code</li>
                  <li>Primary Sector</li>
                  <li>DSPT Status</li>
                  <li>Date of Publication</li>
                </ul>
              </div>

              <div>
                <p className="font-medium text-gray-800 mb-2">Tips</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>Use official organization codes</li>
                  <li>Select the most accurate sector</li>
                  <li>Use the publication date from official DSPT records</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
};

export default CreateRecord;