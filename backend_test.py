import requests
import sys
import json
from datetime import datetime

class CGHireAPITester:
    def __init__(self, base_url="https://pipeline-hiring.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.artist_token = None
        self.client_token = None
        self.artist_user = None
        self.client_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test_result(self, test_name, passed, message="", response_data=None):
        """Log test results for tracking"""
        self.tests_run += 1
        if passed:
            self.tests_passed += 1
        
        self.test_results.append({
            "test": test_name,
            "passed": passed,
            "message": message,
            "data": response_data if response_data else {}
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if not headers:
            headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        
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
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"error": "No JSON response"}

            if success:
                print(f"✅ Passed - Status: {response.status_code}")
                self.log_test_result(name, True, f"Status: {response.status_code}", response_data)
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response_data}")
                self.log_test_result(name, False, f"Expected {expected_status}, got {response.status_code}", response_data)

            return success, response_data

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.log_test_result(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_api_root(self):
        """Test API root endpoint"""
        success, response = self.run_test(
            "API Root",
            "GET",
            "",
            200
        )
        return success

    def test_register_artist(self):
        """Test artist registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        artist_data = {
            "name": f"Test Artist {timestamp}",
            "email": f"artist_{timestamp}@test.com",
            "password": "TestPass123!",
            "role": "artist"
        }
        
        success, response = self.run_test(
            "Register Artist",
            "POST",
            "auth/register",
            200,
            data=artist_data
        )
        
        if success and 'access_token' in response:
            self.artist_token = response['access_token']
            self.artist_user = response['user']
            print(f"   Artist ID: {self.artist_user['id']}")
        
        return success

    def test_register_client(self):
        """Test client registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        client_data = {
            "name": f"Test Client {timestamp}",
            "email": f"client_{timestamp}@test.com", 
            "password": "TestPass123!",
            "role": "client"
        }
        
        success, response = self.run_test(
            "Register Client",
            "POST",
            "auth/register",
            200,
            data=client_data
        )
        
        if success and 'access_token' in response:
            self.client_token = response['access_token']
            self.client_user = response['user']
            print(f"   Client ID: {self.client_user['id']}")
        
        return success

    def test_login_artist(self):
        """Test artist login"""
        if not self.artist_user:
            return False
            
        login_data = {
            "email": self.artist_user['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "Login Artist",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        
        return success

    def test_get_me_endpoint(self):
        """Test /auth/me endpoint"""
        if not self.artist_token:
            return False
            
        self.token = self.artist_token
        success, response = self.run_test(
            "Get Current User (Me)",
            "GET",
            "auth/me", 
            200
        )
        return success

    def test_update_artist_profile(self):
        """Test artist profile update"""
        if not self.artist_user or not self.artist_token:
            return False
            
        self.token = self.artist_token
        profile_data = {
            "user_id": self.artist_user['id'],
            "bio": "Experienced 3D artist with focus on character modeling",
            "title": "Senior 3D Character Artist", 
            "skills": [
                {"name": "3D Modeling", "level": "expert"},
                {"name": "Texturing", "level": "intermediate"}
            ],
            "tools": ["Blender", "Maya", "ZBrush"],
            "experience_years": 5,
            "hourly_rate": 75.0,
            "portfolio": [
                {
                    "title": "Fantasy Character",
                    "description": "High-poly fantasy warrior character",
                    "image_url": "https://example.com/image1.jpg",
                    "project_type": "Character",
                    "tags": ["fantasy", "character", "warrior"]
                }
            ],
            "availability": "available"
        }
        
        success, response = self.run_test(
            "Update Artist Profile",
            "PUT",
            "artist/profile",
            200,
            data=profile_data
        )
        
        return success

    def test_get_artist_profile(self):
        """Test getting artist profile"""
        if not self.artist_user:
            return False
            
        success, response = self.run_test(
            "Get Artist Profile",
            "GET",
            f"artist/profile/{self.artist_user['id']}",
            200
        )
        
        return success

    def test_search_artists(self):
        """Test artist search endpoint"""
        success, response = self.run_test(
            "Search Artists",
            "GET",
            "artists?skills=3D Modeling&availability=available",
            200
        )
        
        return success

    def test_create_job(self):
        """Test job creation by client"""
        if not self.client_user or not self.client_token:
            return False
            
        self.token = self.client_token
        job_data = {
            "title": "3D Character Artist Needed",
            "description": "Looking for an experienced 3D character artist to create a fantasy warrior character for our upcoming game.",
            "required_skills": ["3D Modeling", "Texturing", "Character Design"],
            "budget_min": 1000.0,
            "budget_max": 2500.0, 
            "project_type": "Character",
            "duration": "2-3 weeks"
        }
        
        success, response = self.run_test(
            "Create Job",
            "POST",
            "jobs", 
            200,
            data=job_data
        )
        
        if success and 'id' in response:
            self.job_id = response['id']
            print(f"   Job ID: {self.job_id}")
        
        return success

    def test_get_jobs(self):
        """Test getting job listings"""
        success, response = self.run_test(
            "Get Jobs List",
            "GET",
            "jobs?status=open",
            200
        )
        
        return success

    def test_get_job_detail(self):
        """Test getting specific job details"""
        if not hasattr(self, 'job_id'):
            return False
            
        success, response = self.run_test(
            "Get Job Details",
            "GET",
            f"jobs/{self.job_id}",
            200
        )
        
        return success

    def test_create_application(self):
        """Test job application by artist"""
        if not hasattr(self, 'job_id') or not self.artist_token:
            return False
            
        self.token = self.artist_token
        application_data = {
            "job_id": self.job_id,
            "cover_letter": "I am very interested in this character modeling project. With 5 years of experience in 3D character creation, I believe I can deliver high-quality work that meets your requirements.",
            "proposed_rate": 80.0
        }
        
        success, response = self.run_test(
            "Create Application",
            "POST",
            "applications",
            200,
            data=application_data
        )
        
        return success

    def test_get_my_applications(self):
        """Test getting artist's applications"""
        if not self.artist_token:
            return False
            
        self.token = self.artist_token
        success, response = self.run_test(
            "Get My Applications",
            "GET",
            "applications/my",
            200
        )
        
        return success

    def test_payment_endpoints(self):
        """Test payment related endpoints"""
        if not self.client_token:
            return False
            
        self.token = self.client_token
        
        # Test creating checkout session
        session_data = {
            "package_id": "project_small",
            "origin_url": "https://pipeline-hiring.preview.emergentagent.com"
        }
        
        success, response = self.run_test(
            "Create Checkout Session",
            "POST",
            "payments/checkout/session",
            200,
            data=session_data
        )
        
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting CGHire API Tests...")
        print(f"Base URL: {self.base_url}")
        print("=" * 60)
        
        # Test sequence
        tests = [
            ("API Root", self.test_api_root),
            ("Register Artist", self.test_register_artist),
            ("Register Client", self.test_register_client),
            ("Login Artist", self.test_login_artist),
            ("Get Current User", self.test_get_me_endpoint),
            ("Update Artist Profile", self.test_update_artist_profile),
            ("Get Artist Profile", self.test_get_artist_profile),
            ("Search Artists", self.test_search_artists),
            ("Create Job", self.test_create_job),
            ("Get Jobs List", self.test_get_jobs),
            ("Get Job Details", self.test_get_job_detail),
            ("Create Application", self.test_create_application),
            ("Get My Applications", self.test_get_my_applications),
            ("Payment Endpoints", self.test_payment_endpoints)
        ]
        
        for test_name, test_func in tests:
            try:
                test_func()
            except Exception as e:
                print(f"❌ {test_name} - Exception: {str(e)}")
                self.log_test_result(test_name, False, f"Exception: {str(e)}")
        
        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 FINAL RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%" if self.tests_run > 0 else "No tests run")
        
        # Print failed tests
        failed_tests = [r for r in self.test_results if not r['passed']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   - {test['test']}: {test['message']}")
        
        return self.tests_passed == self.tests_run


def main():
    tester = CGHireAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1


if __name__ == "__main__":
    sys.exit(main())