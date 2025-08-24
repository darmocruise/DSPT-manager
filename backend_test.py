import requests
import sys
import json
import time
from datetime import datetime

class DSPTRBACTester:
    def __init__(self, base_url="https://doc-edit-control.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tokens = {}
        self.users = {}
        self.mfa_secrets = {}
        self.backup_codes = {}
        self.tests_run = 0
        self.tests_passed = 0
        self.test_record_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, description=""):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   Description: {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_authentication(self):
        """Test authentication for all user roles"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        test_accounts = [
            ("admin", "admin123", "admin"),
            ("editor", "editor123", "editor"), 
            ("viewer", "viewer123", "viewer")
        ]
        
        for username, password, expected_role in test_accounts:
            success, response = self.run_test(
                f"Login as {username}",
                "POST",
                "auth/login",
                200,
                data={"username": username, "password": password},
                description=f"Testing login for {expected_role} role"
            )
            
            if success and 'access_token' in response:
                self.tokens[username] = response['access_token']
                self.users[username] = response['user']
                print(f"   ✅ Token obtained for {username}")
                print(f"   ✅ Role: {response['user']['role']}")
                
                # Test /auth/me endpoint
                me_success, me_response = self.run_test(
                    f"Get current user info for {username}",
                    "GET",
                    "auth/me",
                    200,
                    token=self.tokens[username],
                    description="Verify token validation"
                )
                
                if me_success:
                    print(f"   ✅ User info retrieved: {me_response['username']} ({me_response['role']})")
            else:
                print(f"   ❌ Failed to login as {username}")

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD STATISTICS")
        print("="*50)
        
        for username in self.tokens:
            success, response = self.run_test(
                f"Dashboard stats for {username}",
                "GET",
                "dashboard/stats",
                200,
                token=self.tokens[username],
                description="Get dashboard statistics"
            )
            
            if success:
                print(f"   ✅ Total records: {response.get('total_records', 'N/A')}")
                print(f"   ✅ Status breakdown: {len(response.get('status_breakdown', []))} statuses")
                print(f"   ✅ Sector breakdown: {len(response.get('sector_breakdown', []))} sectors")

    def test_dspt_search(self):
        """Test DSPT records search functionality"""
        print("\n" + "="*50)
        print("TESTING DSPT RECORDS SEARCH")
        print("="*50)
        
        # Test basic search (all users should be able to search)
        for username in self.tokens:
            success, response = self.run_test(
                f"Basic search for {username}",
                "POST",
                "dspt/search",
                200,
                data={"page": 1, "limit": 10},
                token=self.tokens[username],
                description="Basic search with pagination"
            )
            
            if success:
                print(f"   ✅ Total records: {response.get('total', 'N/A')}")
                print(f"   ✅ Records returned: {len(response.get('records', []))}")
                print(f"   ✅ Total pages: {response.get('total_pages', 'N/A')}")
                
                # Store a record ID for later tests
                if response.get('records') and not self.test_record_id:
                    self.test_record_id = response['records'][0]['id']
                    print(f"   ✅ Test record ID stored: {self.test_record_id}")

        # Test search with filters
        search_tests = [
            {"search": "NHS", "description": "Search by organization name"},
            {"status_filter": "Met", "description": "Filter by status"},
            {"sector_filter": "NHS", "description": "Filter by sector"},
            {"search": "NHS", "status_filter": "Met", "description": "Combined search and filter"}
        ]
        
        for search_params in search_tests:
            success, response = self.run_test(
                f"Search with filters: {search_params['description']}",
                "POST",
                "dspt/search",
                200,
                data={**search_params, "page": 1, "limit": 5},
                token=self.tokens['viewer'],
                description=search_params['description']
            )

    def test_record_details(self):
        """Test getting individual record details"""
        print("\n" + "="*50)
        print("TESTING RECORD DETAILS")
        print("="*50)
        
        if not self.test_record_id:
            print("❌ No test record ID available, skipping record details tests")
            return
            
        # All users should be able to view record details
        for username in self.tokens:
            success, response = self.run_test(
                f"Get record details for {username}",
                "GET",
                f"dspt/{self.test_record_id}",
                200,
                token=self.tokens[username],
                description="View individual record details"
            )
            
            if success:
                print(f"   ✅ Record: {response.get('organisation_name', 'N/A')}")
                print(f"   ✅ Status: {response.get('status', 'N/A')}")
                print(f"   ✅ Sector: {response.get('primary_sector', 'N/A')}")

    def test_create_record_permissions(self):
        """Test record creation permissions"""
        print("\n" + "="*50)
        print("TESTING CREATE RECORD PERMISSIONS")
        print("="*50)
        
        test_record = {
            "code": "TEST001",
            "organisation_name": "Test Organization",
            "status": "Met",
            "date_of_publication": "2024-01-01",
            "primary_sector": "Test Sector",
            "integrated_care_board": "Test ICB"
        }
        
        # Admin should be able to create
        success, response = self.run_test(
            "Create record as admin",
            "POST",
            "dspt",
            200,
            data=test_record,
            token=self.tokens['admin'],
            description="Admin should be able to create records"
        )
        
        created_record_id = None
        if success:
            created_record_id = response.get('id')
            print(f"   ✅ Record created with ID: {created_record_id}")
        
        # Editor should be able to create
        editor_record = {**test_record, "code": "TEST002", "organisation_name": "Test Organization 2"}
        success, response = self.run_test(
            "Create record as editor",
            "POST",
            "dspt",
            200,
            data=editor_record,
            token=self.tokens['editor'],
            description="Editor should be able to create records"
        )
        
        # Viewer should NOT be able to create
        viewer_record = {**test_record, "code": "TEST003", "organisation_name": "Test Organization 3"}
        success, response = self.run_test(
            "Create record as viewer (should fail)",
            "POST",
            "dspt",
            403,
            data=viewer_record,
            token=self.tokens['viewer'],
            description="Viewer should NOT be able to create records"
        )
        
        return created_record_id

    def test_update_record_permissions(self, record_id):
        """Test record update permissions"""
        print("\n" + "="*50)
        print("TESTING UPDATE RECORD PERMISSIONS")
        print("="*50)
        
        if not record_id:
            print("❌ No record ID available for update tests")
            return
            
        update_data = {
            "organisation_name": "Updated Test Organization",
            "status": "Exceeded"
        }
        
        # Admin should be able to update
        success, response = self.run_test(
            "Update record as admin",
            "PUT",
            f"dspt/{record_id}",
            200,
            data=update_data,
            token=self.tokens['admin'],
            description="Admin should be able to update records"
        )
        
        # Editor should be able to update
        editor_update = {"organisation_name": "Editor Updated Organization"}
        success, response = self.run_test(
            "Update record as editor",
            "PUT",
            f"dspt/{record_id}",
            200,
            data=editor_update,
            token=self.tokens['editor'],
            description="Editor should be able to update records"
        )
        
        # Viewer should NOT be able to update
        viewer_update = {"organisation_name": "Viewer Updated Organization"}
        success, response = self.run_test(
            "Update record as viewer (should fail)",
            "PUT",
            f"dspt/{record_id}",
            403,
            data=viewer_update,
            token=self.tokens['viewer'],
            description="Viewer should NOT be able to update records"
        )

    def test_delete_record_permissions(self, record_id):
        """Test record deletion permissions"""
        print("\n" + "="*50)
        print("TESTING DELETE RECORD PERMISSIONS")
        print("="*50)
        
        if not record_id:
            print("❌ No record ID available for delete tests")
            return
            
        # Editor should NOT be able to delete
        success, response = self.run_test(
            "Delete record as editor (should fail)",
            "DELETE",
            f"dspt/{record_id}",
            403,
            token=self.tokens['editor'],
            description="Editor should NOT be able to delete records"
        )
        
        # Viewer should NOT be able to delete
        success, response = self.run_test(
            "Delete record as viewer (should fail)",
            "DELETE",
            f"dspt/{record_id}",
            403,
            token=self.tokens['viewer'],
            description="Viewer should NOT be able to delete records"
        )
        
        # Admin should be able to delete
        success, response = self.run_test(
            "Delete record as admin",
            "DELETE",
            f"dspt/{record_id}",
            200,
            token=self.tokens['admin'],
            description="Admin should be able to delete records"
        )

    def test_mfa_setup_flow(self):
        """Test MFA setup process"""
        print("\n" + "="*50)
        print("TESTING MFA SETUP FLOW")
        print("="*50)
        
        # Test MFA setup for admin user
        username = "admin"
        if username not in self.tokens:
            print(f"❌ No token available for {username}, skipping MFA tests")
            return
            
        # 1. Test MFA setup endpoint
        success, response = self.run_test(
            f"MFA setup for {username}",
            "POST",
            "auth/mfa/setup",
            200,
            token=self.tokens[username],
            description="Generate MFA secret and QR code"
        )
        
        if success:
            self.mfa_secrets[username] = response.get('secret')
            self.backup_codes[username] = response.get('backup_codes', [])
            print(f"   ✅ MFA secret generated: {self.mfa_secrets[username][:10]}...")
            print(f"   ✅ QR code generated: {'qr_code' in response}")
            print(f"   ✅ Backup codes generated: {len(self.backup_codes[username])} codes")
        
        # 2. Test MFA verification with invalid token (should fail)
        success, response = self.run_test(
            f"MFA setup verification with invalid token",
            "POST",
            "auth/mfa/verify-setup",
            400,
            data={"mfa_token": "123456"},
            token=self.tokens[username],
            description="Should reject invalid MFA token"
        )
        
        # 3. Test MFA verification with valid token (simulate)
        # Note: In real testing, you'd use a TOTP library to generate valid tokens
        # For this test, we'll simulate the process
        print(f"   ⚠️  MFA verification with real TOTP token requires authenticator app")
        print(f"   ⚠️  In production, use pyotp.TOTP(secret).now() to generate valid token")

    def test_mfa_login_flow(self):
        """Test MFA-enabled login flow"""
        print("\n" + "="*50)
        print("TESTING MFA LOGIN FLOW")
        print("="*50)
        
        # First, we need to enable MFA for a user (simulate)
        # In real scenario, this would be done through the setup flow
        
        # Test login for user without MFA (should work normally)
        success, response = self.run_test(
            "Login without MFA enabled",
            "POST",
            "auth/login",
            200,
            data={"username": "viewer", "password": "viewer123"},
            description="Normal login for user without MFA"
        )
        
        if success:
            print(f"   ✅ Normal login successful")
            print(f"   ✅ Requires MFA: {response.get('requires_mfa', False)}")
        
        # Test MFA verification endpoint with invalid credentials
        success, response = self.run_test(
            "MFA verification with invalid credentials",
            "POST",
            "auth/verify-mfa",
            401,
            data={"username": "invalid", "password": "invalid", "mfa_token": "123456"},
            description="Should reject invalid credentials"
        )
        
        # Test MFA verification with valid credentials but invalid MFA token
        success, response = self.run_test(
            "MFA verification with invalid MFA token",
            "POST",
            "auth/verify-mfa",
            401,
            data={"username": "admin", "password": "admin123", "mfa_token": "123456"},
            description="Should reject invalid MFA token"
        )

    def test_mfa_management_endpoints(self):
        """Test MFA management endpoints"""
        print("\n" + "="*50)
        print("TESTING MFA MANAGEMENT ENDPOINTS")
        print("="*50)
        
        username = "admin"
        if username not in self.tokens:
            print(f"❌ No token available for {username}, skipping MFA management tests")
            return
        
        # Test get backup codes (should fail if MFA not enabled)
        success, response = self.run_test(
            "Get backup codes without MFA enabled",
            "GET",
            "auth/mfa/backup-codes",
            400,
            token=self.tokens[username],
            description="Should fail if MFA not enabled"
        )
        
        # Test regenerate backup codes (should fail if MFA not enabled)
        success, response = self.run_test(
            "Regenerate backup codes without MFA enabled",
            "POST",
            "auth/mfa/regenerate-backup-codes",
            400,
            token=self.tokens[username],
            description="Should fail if MFA not enabled"
        )
        
        # Test disable MFA (should work even if not enabled)
        success, response = self.run_test(
            "Disable MFA",
            "POST",
            "auth/mfa/disable",
            200,
            token=self.tokens[username],
            description="Should disable MFA (or confirm already disabled)"
        )
        
        if success:
            print(f"   ✅ MFA disable response: {response.get('message', 'Success')}")

    def test_mfa_security_features(self):
        """Test MFA security features"""
        print("\n" + "="*50)
        print("TESTING MFA SECURITY FEATURES")
        print("="*50)
        
        # Test MFA endpoints without authentication
        mfa_endpoints = [
            ("auth/mfa/setup", "POST"),
            ("auth/mfa/backup-codes", "GET"),
            ("auth/mfa/regenerate-backup-codes", "POST"),
            ("auth/mfa/disable", "POST")
        ]
        
        for endpoint, method in mfa_endpoints:
            success, response = self.run_test(
                f"Access {endpoint} without token (should fail)",
                method,
                endpoint,
                401,
                description="MFA endpoints should require authentication"
            )
        
        # Test MFA setup verification without setup in progress
        if "admin" in self.tokens:
            success, response = self.run_test(
                "MFA verification without setup in progress",
                "POST",
                "auth/mfa/verify-setup",
                400,
                data={"mfa_token": "123456"},
                token=self.tokens["admin"],
                description="Should fail if no MFA setup in progress"
            )

    def test_unauthorized_access(self):
        """Test unauthorized access attempts"""
        print("\n" + "="*50)
        print("TESTING UNAUTHORIZED ACCESS")
        print("="*50)
        
        # Test without token
        success, response = self.run_test(
            "Access without token (should fail)",
            "GET",
            "dashboard/stats",
            401,
            description="Should require authentication"
        )
        
        # Test with invalid token
        success, response = self.run_test(
            "Access with invalid token (should fail)",
            "GET",
            "dashboard/stats",
            401,
            token="invalid_token_here",
            description="Should reject invalid tokens"
        )

def main():
    print("🚀 Starting DSPT RBAC Backend API Tests with MFA")
    print("="*60)
    
    tester = DSPTRBACTester()
    
    # Run all tests
    tester.test_authentication()
    
    if not tester.tokens:
        print("\n❌ Authentication failed for all users, stopping tests")
        return 1
    
    # Basic functionality tests
    tester.test_unauthorized_access()
    tester.test_dashboard_stats()
    tester.test_dspt_search()
    tester.test_record_details()
    
    # Test CRUD permissions
    created_record_id = tester.test_create_record_permissions()
    tester.test_update_record_permissions(created_record_id)
    tester.test_delete_record_permissions(created_record_id)
    
    # MFA-specific tests
    print("\n" + "🔐"*20)
    print("STARTING MFA-SPECIFIC TESTS")
    print("🔐"*20)
    
    tester.test_mfa_setup_flow()
    tester.test_mfa_login_flow()
    tester.test_mfa_management_endpoints()
    tester.test_mfa_security_features()
    
    # Print final results
    print("\n" + "="*60)
    print("📊 FINAL TEST RESULTS")
    print("="*60)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("\n🎉 All tests passed! Backend API with MFA is working correctly.")
        return 0
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} tests failed. Please check the issues above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())