"""
CGHire Backend API Tests - Iteration 2
Testing new features:
1. Email verification registration flow
2. Application status update (Accept/Reject)
3. Messaging system
4. Leaderboard endpoints
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="module")
def test_email():
    """Generate unique test email"""
    return f"test_{uuid.uuid4().hex[:8]}@example.com"

@pytest.fixture(scope="module")
def client_email():
    """Generate unique client email"""
    return f"client_{uuid.uuid4().hex[:8]}@example.com"


class TestHealthCheck:
    """Basic API health check"""
    
    def test_api_root(self, api_client):
        """Test API root endpoint"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"API root response: {data}")


class TestEmailVerificationFlow:
    """Email verification registration flow tests"""
    
    def test_request_verification(self, api_client, test_email):
        """Step 1: Request verification code"""
        response = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": test_email,
                "name": "Test Artist",
                "password": "testpass123",
                "role": "artist"
            }
        )
        assert response.status_code == 200
        data = response.json()
        
        # Check response structure
        assert "message" in data
        assert "email" in data
        assert data["email"] == test_email
        
        # Debug code should be present (SendGrid not configured)
        assert "debug_code" in data
        print(f"Verification requested: {data}")
        
        # Store debug code for next test
        return data.get("debug_code")
    
    def test_verify_email_and_complete_registration(self, api_client):
        """Step 2: Verify email and complete registration"""
        verify_email = f"verify_{uuid.uuid4().hex[:8]}@example.com"
        
        # First request verification to get code
        req_response = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": verify_email,
                "name": "Verify Test User",
                "password": "testpass123",
                "role": "artist"
            }
        )
        assert req_response.status_code == 200
        debug_code = req_response.json().get("debug_code")
        
        if not debug_code:
            pytest.skip("No debug code available - SendGrid might be configured")
        
        # Verify email
        verify_response = api_client.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={
                "email": verify_email,
                "code": debug_code
            }
        )
        assert verify_response.status_code == 200
        data = verify_response.json()
        
        # Check token and user data
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == verify_email
        assert data["user"]["role"] == "artist"
        print(f"User registered successfully: {data['user']['email']}")
    
    def test_verify_email_invalid_code(self, api_client):
        """Test verification with wrong code"""
        invalid_email = f"invalid_{uuid.uuid4().hex[:8]}@example.com"
        
        # Request verification
        api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": invalid_email,
                "name": "Invalid Code Test",
                "password": "testpass123",
                "role": "artist"
            }
        )
        
        # Try wrong code
        response = api_client.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={
                "email": invalid_email,
                "code": "000000"  # Wrong code
            }
        )
        assert response.status_code == 400
        assert "Invalid verification code" in response.json().get("detail", "")
    
    def test_duplicate_email_registration(self, api_client):
        """Test that duplicate email registration is rejected"""
        email = f"duplicate_{uuid.uuid4().hex[:8]}@example.com"
        
        # First registration
        req1 = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": email,
                "name": "First User",
                "password": "testpass123",
                "role": "artist"
            }
        )
        assert req1.status_code == 200
        code = req1.json().get("debug_code")
        
        # Complete registration
        api_client.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={"email": email, "code": code}
        )
        
        # Try to register same email again
        req2 = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": email,
                "name": "Second User",
                "password": "testpass123",
                "role": "artist"
            }
        )
        assert req2.status_code == 400
        assert "already registered" in req2.json().get("detail", "").lower()
    
    def test_resend_verification(self, api_client):
        """Test resend verification code"""
        email = f"resend_{uuid.uuid4().hex[:8]}@example.com"
        
        # Request initial verification
        api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": email,
                "name": "Resend Test",
                "password": "testpass123",
                "role": "artist"
            }
        )
        
        # Resend
        response = api_client.post(
            f"{BASE_URL}/api/auth/resend-verification",
            json={"email": email}
        )
        assert response.status_code == 200
        assert "debug_code" in response.json()
        print("Verification code resent successfully")


class TestApplicationStatusUpdate:
    """Test Accept/Reject application functionality"""
    
    @pytest.fixture(scope="class")
    def client_auth(self, api_client, client_email):
        """Create client user and get auth token"""
        email = f"client_app_{uuid.uuid4().hex[:8]}@example.com"
        
        # Register client
        req = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": email,
                "name": "Test Client",
                "password": "testpass123",
                "role": "client"
            }
        )
        code = req.json().get("debug_code")
        
        verify = api_client.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={"email": email, "code": code}
        )
        
        return verify.json()
    
    @pytest.fixture(scope="class")
    def artist_auth(self, api_client):
        """Create artist user and get auth token"""
        email = f"artist_app_{uuid.uuid4().hex[:8]}@example.com"
        
        # Register artist
        req = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": email,
                "name": "Test Artist Applicant",
                "password": "testpass123",
                "role": "artist"
            }
        )
        code = req.json().get("debug_code")
        
        verify = api_client.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={"email": email, "code": code}
        )
        
        return verify.json()
    
    @pytest.fixture(scope="class")
    def created_job(self, api_client, client_auth):
        """Create a job for testing"""
        token = client_auth["access_token"]
        
        response = api_client.post(
            f"{BASE_URL}/api/jobs",
            json={
                "title": "Test Job for Application Status",
                "description": "Testing accept/reject functionality",
                "required_skills": ["3D Modeling", "Blender"],
                "budget_min": 1000,
                "budget_max": 5000,
                "project_type": "Character",
                "duration": "2 weeks"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        return response.json()
    
    @pytest.fixture(scope="class")
    def created_application(self, api_client, artist_auth, created_job):
        """Create application for testing"""
        token = artist_auth["access_token"]
        
        response = api_client.post(
            f"{BASE_URL}/api/applications",
            json={
                "job_id": created_job["id"],
                "cover_letter": "I am interested in this job",
                "proposed_rate": 50.0
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        return response.json()
    
    def test_accept_application(self, api_client, client_auth, created_application, created_job):
        """Test accepting an application"""
        token = client_auth["access_token"]
        app_id = created_application["id"]
        
        response = api_client.patch(
            f"{BASE_URL}/api/applications/{app_id}/status",
            json={"status": "accepted"},
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "accepted"
        assert data["application_id"] == app_id
        print(f"Application accepted: {data}")
    
    def test_reject_application(self, api_client, client_auth, artist_auth, created_job):
        """Test rejecting an application"""
        # Create new application
        artist_token = artist_auth["access_token"]
        client_token = client_auth["access_token"]
        
        # Create another job first
        job_res = api_client.post(
            f"{BASE_URL}/api/jobs",
            json={
                "title": "Test Job for Rejection",
                "description": "Testing rejection",
                "required_skills": ["VFX"],
                "budget_min": 500,
                "budget_max": 1500,
                "project_type": "VFX",
                "duration": "1 week"
            },
            headers={"Authorization": f"Bearer {client_token}"}
        )
        job_id = job_res.json()["id"]
        
        # Apply
        app_res = api_client.post(
            f"{BASE_URL}/api/applications",
            json={
                "job_id": job_id,
                "cover_letter": "Application for rejection test",
                "proposed_rate": 40.0
            },
            headers={"Authorization": f"Bearer {artist_token}"}
        )
        app_id = app_res.json()["id"]
        
        # Reject
        reject_res = api_client.patch(
            f"{BASE_URL}/api/applications/{app_id}/status",
            json={"status": "rejected"},
            headers={"Authorization": f"Bearer {client_token}"}
        )
        
        assert reject_res.status_code == 200
        data = reject_res.json()
        assert data["status"] == "rejected"
        print(f"Application rejected: {data}")
    
    def test_update_application_unauthorized(self, api_client, artist_auth, created_application):
        """Test that artists cannot update application status"""
        token = artist_auth["access_token"]
        
        response = api_client.patch(
            f"{BASE_URL}/api/applications/{created_application['id']}/status",
            json={"status": "accepted"},
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Should fail - only clients can update
        assert response.status_code == 403
        print("Correctly blocked artist from updating application status")


class TestMessagingSystem:
    """Test messaging functionality"""
    
    @pytest.fixture(scope="class")
    def two_users(self, api_client):
        """Create two users for messaging"""
        users = []
        for role in ["client", "artist"]:
            email = f"{role}_msg_{uuid.uuid4().hex[:8]}@example.com"
            req = api_client.post(
                f"{BASE_URL}/api/auth/request-verification",
                json={
                    "email": email,
                    "name": f"Message Test {role.title()}",
                    "password": "testpass123",
                    "role": role
                }
            )
            code = req.json().get("debug_code")
            verify = api_client.post(
                f"{BASE_URL}/api/auth/verify-email",
                json={"email": email, "code": code}
            )
            users.append(verify.json())
        return users
    
    def test_send_message(self, api_client, two_users):
        """Test sending a message"""
        sender = two_users[0]  # client
        receiver = two_users[1]  # artist
        
        response = api_client.post(
            f"{BASE_URL}/api/messages",
            json={
                "receiver_id": receiver["user"]["id"],
                "message": "Hello, I'd like to discuss a project with you."
            },
            headers={"Authorization": f"Bearer {sender['access_token']}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "Hello, I'd like to discuss a project with you."
        assert data["sender_id"] == sender["user"]["id"]
        assert data["receiver_id"] == receiver["user"]["id"]
        print(f"Message sent successfully: {data}")
    
    def test_get_conversations(self, api_client, two_users):
        """Test getting conversations list"""
        sender = two_users[0]
        
        response = api_client.get(
            f"{BASE_URL}/api/conversations",
            headers={"Authorization": f"Bearer {sender['access_token']}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Found {len(data)} conversations")


class TestLeaderboard:
    """Test leaderboard endpoints"""
    
    def test_get_artist_leaderboard(self, api_client):
        """Test artist leaderboard endpoint"""
        response = api_client.get(f"{BASE_URL}/api/leaderboard/artists")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Artist leaderboard: {len(data)} entries")
    
    def test_get_artist_leaderboard_with_category(self, api_client):
        """Test artist leaderboard with category filter"""
        response = api_client.get(
            f"{BASE_URL}/api/leaderboard/artists",
            params={"category": "3D Modeling"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Filtered leaderboard: {len(data)} entries")
    
    def test_get_team_leaderboard(self, api_client):
        """Test team leaderboard endpoint"""
        response = api_client.get(f"{BASE_URL}/api/leaderboard/teams")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Team leaderboard: {len(data)} entries")


class TestLogin:
    """Test login functionality"""
    
    def test_login_success(self, api_client):
        """Test successful login"""
        # Create user first
        email = f"login_test_{uuid.uuid4().hex[:8]}@example.com"
        req = api_client.post(
            f"{BASE_URL}/api/auth/request-verification",
            json={
                "email": email,
                "name": "Login Test User",
                "password": "loginpass123",
                "role": "artist"
            }
        )
        code = req.json().get("debug_code")
        api_client.post(
            f"{BASE_URL}/api/auth/verify-email",
            json={"email": email, "code": code}
        )
        
        # Test login
        login_res = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": email,
                "password": "loginpass123"
            }
        )
        
        assert login_res.status_code == 200
        data = login_res.json()
        assert "access_token" in data
        assert data["user"]["email"] == email
        print(f"Login successful for: {email}")
    
    def test_login_invalid_credentials(self, api_client):
        """Test login with wrong password"""
        response = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "nonexistent@example.com",
                "password": "wrongpassword"
            }
        )
        
        assert response.status_code == 401
        print("Correctly rejected invalid credentials")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
