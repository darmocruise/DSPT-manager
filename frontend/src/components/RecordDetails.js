import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Calendar,
  Building,
  Shield,
  MapPin,
  Hash
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RecordDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isEditor } = useAuth();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecord();
  }, [id]);

  const fetchRecord = async () => {
    try {
      const response = await axios.get(`${API}/dspt/${id}`);
      setRecord(response.data);
    } catch (error) {
      console.error('Error fetching record:', error);
      toast.error('Failed to load record');
      navigate('/records');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this record? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`${API}/dspt/${id}`);
      toast.success('Record deleted successfully');
      navigate('/records');
    } catch (error) {
      console.error('Error deleting record:', error);
      toast.error('Failed to delete record');
    }
  };

  const getStatusBadge = (status) => {
    if (status.toLowerCase().includes('exceeded')) {
      return <Badge className="status-badge status-exceeded text-lg px-4 py-2">Standards Exceeded</Badge>;
    } else if (status.toLowerCase().includes('met')) {
      return <Badge className="status-badge status-met text-lg px-4 py-2">Standards Met</Badge>;
    } else if (status.toLowerCase().includes('not')) {
      return <Badge className="status-badge status-not-met text-lg px-4 py-2">Standards Not Met</Badge>;
    } else {
      return <Badge className="status-badge status-pending text-lg px-4 py-2">Pending Review</Badge>;
    }
  };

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

  if (!record) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">Record not found</p>
        <Link to="/records">
          <Button className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Records
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-4">
          <Link to="/records">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Record Details</h1>
            <p className="text-gray-600 mt-1">
              View and manage DSPT compliance information
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {isEditor && (
            <Link to={`/records/${record.id}/edit`}>
              <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white">
                <Edit className="h-4 w-4 mr-2" />
                Edit Record
              </Button>
            </Link>
          )}
          
          {isAdmin && (
            <Button
              variant="outline"
              onClick={handleDelete}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Record Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Information */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="stats-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building className="h-5 w-5 text-blue-600" />
                <span>Organization Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Organization Name</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {record.organisation_name}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Organization Code</label>
                <div className="mt-1">
                  <code className="text-lg bg-gray-100 px-3 py-2 rounded-lg font-mono">
                    {record.code}
                  </code>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Primary Sector</label>
                <p className="text-lg text-gray-900 mt-1">
                  {record.primary_sector || 'Not specified'}
                </p>
              </div>
              
              {record.integrated_care_board && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Integrated Care Board</label>
                  <p className="text-lg text-gray-900 mt-1">
                    {record.integrated_care_board}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Compliance Status */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5 text-green-600" />
                <span>Compliance Status</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Current Status</label>
                <div className="mt-2">
                  {getStatusBadge(record.status)}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Full Status Description</label>
                <p className="text-lg text-gray-900 mt-1 p-3 bg-gray-50 rounded-lg">
                  {record.status}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Date of Publication</label>
                <div className="flex items-center space-x-2 mt-1">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <p className="text-lg text-gray-900">
                    {record.date_of_publication || 'Not available'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Metadata */}
        <div className="space-y-6">
          <Card className="stats-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Hash className="h-5 w-5 text-purple-600" />
                <span>Record Metadata</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Record ID</label>
                <code className="block text-sm bg-gray-100 px-2 py-1 rounded mt-1 font-mono break-all">
                  {record.id}
                </code>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Created</label>
                <p className="text-sm text-gray-900 mt-1">
                  {new Date(record.created_at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Last Updated</label>
                <p className="text-sm text-gray-900 mt-1">
                  {new Date(record.updated_at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="stats-card">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to="/records" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to All Records
                </Button>
              </Link>
              
              {isEditor && (
                <Link to={`/records/${record.id}/edit`} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit This Record
                  </Button>
                </Link>
              )}
              
              {isAdmin && (
                <Button
                  variant="outline"
                  className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Record
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RecordDetails;