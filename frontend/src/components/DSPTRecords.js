import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Trash2, 
  Plus,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DSPTRecords = () => {
  const { isAdmin, isEditor } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [recordsPerPage] = useState(20);

  useEffect(() => {
    fetchRecords();
  }, [currentPage, searchTerm, statusFilter, sectorFilter]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/dspt/search`, {
        page: currentPage,
        limit: recordsPerPage,
        search: searchTerm || null,
        status_filter: statusFilter || null,
        sector_filter: sectorFilter || null
      });

      setRecords(response.data.records);
      setTotalRecords(response.data.total);
      setTotalPages(response.data.total_pages);
    } catch (error) {
      console.error('Error fetching records:', error);
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page when searching
  };

  const handleStatusFilter = (value) => {
    setStatusFilter(value === 'all' ? '' : value);
    setCurrentPage(1);
  };

  const handleSectorFilter = (value) => {
    setSectorFilter(value === 'all' ? '' : value);
    setCurrentPage(1);
  };

  const handleDelete = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;

    try {
      await axios.delete(`${API}/dspt/${recordId}`);
      toast.success('Record deleted successfully');
      fetchRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
      toast.error('Failed to delete record');
    }
  };

  const getStatusBadge = (status) => {
    if (status.toLowerCase().includes('exceeded')) {
      return <Badge className="status-badge status-exceeded">Exceeded</Badge>;
    } else if (status.toLowerCase().includes('met')) {
      return <Badge className="status-badge status-met">Met</Badge>;
    } else if (status.toLowerCase().includes('not')) {
      return <Badge className="status-badge status-not-met">Not Met</Badge>;
    } else {
      return <Badge className="status-badge status-pending">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">DSPT Records</h1>
          <p className="text-gray-600 mt-1">
            Manage NHS organization data security compliance records
          </p>
        </div>
        
        {isEditor && (
          <Link to="/create">
            <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg">
              <Plus className="h-4 w-4 mr-2" />
              Create Record
            </Button>
          </Link>
        )}
      </div>

      {/* Search and Filter Bar */}
      <Card className="search-bar">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by organization name, code, or care board..."
                  value={searchTerm}
                  onChange={handleSearch}
                  className="pl-10 focus-ring"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <Select value={statusFilter || 'all'} onValueChange={handleStatusFilter}>
                <SelectTrigger className="focus-ring">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="met">Standards Met</SelectItem>
                  <SelectItem value="exceeded">Standards Exceeded</SelectItem>
                  <SelectItem value="not">Standards Not Met</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sector Filter */}
            <div>
              <Select value={sectorFilter || 'all'} onValueChange={handleSectorFilter}>
                <SelectTrigger className="focus-ring">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Sector" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sectors</SelectItem>
                  <SelectItem value="NHS">NHS</SelectItem>
                  <SelectItem value="Hospital">Hospital</SelectItem>
                  <SelectItem value="GP">GP Practice</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-gray-600">
              Showing <span className="font-medium">{((currentPage - 1) * recordsPerPage) + 1}</span> to{' '}
              <span className="font-medium">
                {Math.min(currentPage * recordsPerPage, totalRecords)}
              </span> of{' '}
              <span className="font-medium">{totalRecords.toLocaleString()}</span> records
            </p>
            
            <Button
              variant="outline"
              size="sm"
              onClick={fetchRecords}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Records Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading records...</span>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No records found</p>
              <p className="text-gray-400 mt-2">Try adjusting your search or filter criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Code</th>
                    <th>Status</th>
                    <th>Published</th>
                    <th>Sector</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <div>
                          <p className="font-medium text-gray-900 truncate max-w-xs">
                            {record.organisation_name}
                          </p>
                          {record.integrated_care_board && (
                            <p className="text-sm text-gray-500 truncate max-w-xs">
                              {record.integrated_care_board}
                            </p>
                          )}
                        </div>
                      </td>
                      <td>
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {record.code}
                        </code>
                      </td>
                      <td>{getStatusBadge(record.status)}</td>
                      <td className="text-sm text-gray-600">
                        {record.date_of_publication}
                      </td>
                      <td className="text-sm text-gray-600 truncate max-w-xs">
                        {record.primary_sector}
                      </td>
                      <td>
                        <div className="flex items-center space-x-2">
                          <Link to={`/records/${record.id}`}>
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          
                          {isEditor && (
                            <Link to={`/records/${record.id}/edit`}>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          
                          {isAdmin && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(record.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Page <span className="font-medium">{currentPage}</span> of{' '}
            <span className="font-medium">{totalPages}</span>
          </p>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DSPTRecords;