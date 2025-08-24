import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { 
  ArrowLeft, 
  Save, 
  Edit,
  Building,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EditRecord = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isEditor } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [originalRecord, setOriginalRecord] = useState(null);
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

  useEffect(() => {
    fetchRecord();
  }, [id]);

  const fetchRecord = async () => {
    try {
      const response = await axios.get(`${API}/dspt/${id}`);
      const record = response.data;
      setOriginalRecord(record);
      setFormData({
        code: record.code,
        organisation_name: record.organisation_name,
        status: record.status,
        date_of_publication: record.date_of_publication,
        primary_sector: record.primary_sector,
        integrated_care_board: record.integrated_care_board || ''
      });
    } catch (error) {
      console.error('Error fetching record:', error);
      toast.error('Failed to load record');
      navigate('/records');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Only send changed fields
      const changedFields = {};
      Object.keys(formData).forEach(key => {
        if (formData[key] !== originalRecord[key]) {
          changedFields[key] = formData[key];
        }
      });

      if (Object.keys(changedFields).length === 0) {
        toast.info('No changes to save');
        setSaving(false);
        return;
      }

      await axios.put(`${API}/dspt/${id}`, changedFields);
      toast.success('Record updated successfully');
      navigate(`/records/${id}`);
    } catch (error) {
      console.error('Error updating record:', error);
      const message = error.response?.data?.detail || 'Failed to update record';
      toast.error(message);
    } finally {
      setSaving(false);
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <div className="w-8 h-8 bg-gray-200 rounded animate-pulse" />
          <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
        </div>
        <Card className="h-96 shimmer" />
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link to={`/records/${id}`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Edit Record</h1>
          <p className="text-gray-600 mt-1">
            Update DSPT compliance information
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
                {formData.organisation_name !== originalRecord?.organisation_name && (
                  <p className="text-xs text-blue-600 mt-1">Changed from: {originalRecord?.organisation_name}</p>
                )}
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
                  placeholder="Enter organization code"
                  required
                  className="form-input focus-ring"
                />
                {formData.code !== originalRecord?.code && (
                  <p className="text-xs text-blue-600 mt-1">Changed from: {originalRecord?.code}</p>
                )}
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
                {formData.primary_sector !== originalRecord?.primary_sector && (
                  <p className="text-xs text-blue-600 mt-1">Changed from: {originalRecord?.primary_sector}</p>
                )}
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
                {formData.integrated_care_board !== originalRecord?.integrated_care_board && (
                  <p className="text-xs text-blue-600 mt-1">
                    Changed from: {originalRecord?.integrated_care_board || 'None'}
                  </p>
                )}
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
                {formData.status !== originalRecord?.status && (
                  <p className="text-xs text-blue-600 mt-1">Changed from: {originalRecord?.status}</p>
                )}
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
                {formData.date_of_publication !== originalRecord?.date_of_publication && (
                  <p className="text-xs text-blue-600 mt-1">Changed from: {originalRecord?.date_of_publication}</p>
                )}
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
                disabled={saving}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
              >
                {saving ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Saving...</span>
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>

              <Link to={`/records/${id}`} className="block">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Change Summary */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle>Changes</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const changes = Object.keys(formData).filter(key => 
                  formData[key] !== originalRecord?.[key]
                );
                
                if (changes.length === 0) {
                  return <p className="text-sm text-gray-500">No changes made</p>;
                }
                
                return (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700">
                      {changes.length} field{changes.length !== 1 ? 's' : ''} modified:
                    </p>
                    <ul className="text-sm text-blue-600 space-y-1">
                      {changes.map(key => (
                        <li key={key} className="flex items-center space-x-1">
                          <Edit className="h-3 w-3" />
                          <span>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
};

export default EditRecord;