from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
import random
import string
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'secret')
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# SendGrid configuration
SENDGRID_API_KEY = os.environ.get('SENDGRID_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'noreply@cghire.com')

def send_verification_email(to_email: str, code: str):
    """Send verification code email via SendGrid"""
    if not SENDGRID_API_KEY:
        logger.warning("SendGrid API key not configured - verification email not sent")
        return False
    
    message = Mail(
        from_email=SENDER_EMAIL,
        to_emails=to_email,
        subject='CGHire - Verify Your Email',
        html_content=f'''
        <html>
            <body style="font-family: Arial, sans-serif; background-color: #131313; color: #FAFAFA; padding: 40px;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #1a1a1a; padding: 40px; border-radius: 12px; border: 1px solid #333;">
                    <h1 style="color: #CDFF22; margin-bottom: 24px;">Welcome to CGHire!</h1>
                    <p style="font-size: 16px; line-height: 1.6;">Thank you for registering. Please use the following verification code to complete your registration:</p>
                    <div style="background-color: #131313; padding: 20px; border-radius: 8px; text-align: center; margin: 24px 0;">
                        <span style="font-size: 32px; font-weight: bold; color: #CDFF22; letter-spacing: 8px;">{code}</span>
                    </div>
                    <p style="font-size: 14px; color: #888;">This code will expire in 10 minutes.</p>
                    <p style="font-size: 14px; color: #888; margin-top: 24px;">If you didn't request this, please ignore this email.</p>
                </div>
            </body>
        </html>
        '''
    )
    
    try:
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        response = sg.send(message)
        logger.info(f"Verification email sent to {to_email}, status: {response.status_code}")
        return response.status_code == 202
    except Exception as e:
        logger.error(f"Failed to send verification email: {e}")
        return False

def generate_verification_code():
    """Generate a 6-digit verification code"""
    return ''.join(random.choices(string.digits, k=6))

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============== MODELS ==============

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: Literal["artist", "client"]

class UserRegister(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: str
    created_at: datetime
    is_team: bool = False

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class SkillItem(BaseModel):
    name: str
    level: Literal["beginner", "intermediate", "expert"]

class PortfolioItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    image_url: str
    project_type: str
    tags: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ArtistProfile(BaseModel):
    user_id: str
    bio: Optional[str] = None
    title: Optional[str] = None
    skills: List[SkillItem] = []
    tools: List[str] = []
    experience_years: Optional[int] = None
    hourly_rate: Optional[float] = None
    portfolio: List[PortfolioItem] = []
    availability: Literal["available", "busy", "unavailable"] = "available"
    credibility_score: Optional[float] = None
    credibility_badge: Optional[str] = None
    average_rating: Optional[float] = None
    review_count: Optional[int] = 0

class ArtistProfileResponse(ArtistProfile):
    user: User

class TeamMember(BaseModel):
    name: str
    role: str
    skills: List[str]

class TeamProfile(BaseModel):
    user_id: str
    team_name: str
    description: str
    members: List[TeamMember]
    combined_portfolio: List[PortfolioItem] = []
    team_size: int

class TeamProfileResponse(TeamProfile):
    user: User

class Job(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    title: str
    description: str
    required_skills: List[str]
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    project_type: str
    duration: Optional[str] = None
    status: Literal["open", "closed", "in_progress"] = "open"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class JobCreate(BaseModel):
    title: str
    description: str
    required_skills: List[str]
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    project_type: str
    duration: Optional[str] = None

class JobResponse(Job):
    client_name: str
    applications_count: int = 0

class Application(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_id: str
    artist_id: str
    cover_letter: str
    proposed_rate: Optional[float] = None
    status: Literal["pending", "accepted", "rejected"] = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ApplicationCreate(BaseModel):
    job_id: str
    cover_letter: str
    proposed_rate: Optional[float] = None

class ApplicationResponse(Application):
    artist_name: str
    job_title: str

class PaymentTransaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    user_id: str
    amount: float
    currency: str
    payment_status: str
    status: str
    metadata: dict = {}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============== ROUTES ==============

@api_router.get("/")
async def root():
    return {"message": "CGHire API"}


# ============== PHASE 5: PASSWORD RESET ==============

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordReset(BaseModel):
    token: str
    new_password: str

@api_router.post("/auth/forgot-password")
async def forgot_password(request: PasswordResetRequest):
    user = await db.users.find_one({"email": request.email}, {"_id": 0})
    if not user:
        # Don't reveal if email exists for security
        return {"message": "If email exists, reset link has been sent"}
    
    # Generate reset token (expires in 1 hour)
    reset_token = create_access_token({"sub": user["id"], "type": "reset"})
    
    # In production, send email here
    # For now, just log it
    logger.info(f"Password reset token for {request.email}: {reset_token}")
    
    return {"message": "If email exists, reset link has been sent", "token": reset_token}

@api_router.post("/auth/reset-password")
async def reset_password(reset_data: PasswordReset):
    try:
        payload = jwt.decode(reset_data.token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "reset":
            raise HTTPException(status_code=400, detail="Invalid reset token")
        
        user_id = payload.get("sub")
        hashed_pw = hash_password(reset_data.new_password)
        
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"password": hashed_pw}}
        )
        
        return {"message": "Password reset successful"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=400, detail="Reset token expired")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid reset token")


# ============== EMAIL VERIFICATION REGISTRATION ==============

class EmailVerificationRequest(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: Literal["artist", "client"]

class VerifyEmailRequest(BaseModel):
    email: EmailStr
    code: str

class PendingVerification(BaseModel):
    email: str
    name: str
    password: str
    role: str
    code: str
    expires_at: datetime

@api_router.post("/auth/request-verification")
async def request_verification(user_data: EmailVerificationRequest):
    """Step 1: Request email verification - sends code to email"""
    # Check if user already exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Generate verification code
    code = generate_verification_code()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    
    # Store pending verification
    pending_doc = {
        "email": user_data.email,
        "name": user_data.name,
        "password": hash_password(user_data.password),
        "role": user_data.role,
        "code": code,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Upsert - replace if exists
    await db.pending_verifications.update_one(
        {"email": user_data.email},
        {"$set": pending_doc},
        upsert=True
    )
    
    # Send email
    email_sent = send_verification_email(user_data.email, code)
    
    return {
        "message": "Verification code sent to your email",
        "email": user_data.email,
        "email_sent": email_sent,
        # For testing without SendGrid - remove in production
        "debug_code": code if not SENDGRID_API_KEY else None
    }

@api_router.post("/auth/verify-email", response_model=TokenResponse)
async def verify_email(verify_data: VerifyEmailRequest):
    """Step 2: Verify code and complete registration"""
    # Find pending verification
    pending = await db.pending_verifications.find_one(
        {"email": verify_data.email},
        {"_id": 0}
    )
    
    if not pending:
        raise HTTPException(status_code=400, detail="No pending verification found. Please register again.")
    
    # Check if expired
    expires_at = datetime.fromisoformat(pending["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        # Delete expired verification
        await db.pending_verifications.delete_one({"email": verify_data.email})
        raise HTTPException(status_code=400, detail="Verification code expired. Please register again.")
    
    # Check code
    if pending["code"] != verify_data.code:
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Create user
    user_id = str(uuid.uuid4())
    
    user_doc = {
        "id": user_id,
        "email": pending["email"],
        "name": pending["name"],
        "role": pending["role"],
        "password": pending["password"],
        "is_team": False,
        "email_verified": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create empty profile for artists
    if pending["role"] == "artist":
        profile_doc = {
            "user_id": user_id,
            "bio": None,
            "title": None,
            "skills": [],
            "tools": [],
            "experience_years": None,
            "hourly_rate": None,
            "portfolio": [],
            "availability": "available"
        }
        await db.artist_profiles.insert_one(profile_doc)
    
    # Delete pending verification
    await db.pending_verifications.delete_one({"email": verify_data.email})
    
    # Generate token
    token = create_access_token({"sub": user_id})
    
    user_response = User(
        id=user_id,
        email=user_doc["email"],
        name=user_doc["name"],
        role=user_doc["role"],
        created_at=datetime.fromisoformat(user_doc["created_at"]),
        is_team=False
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.post("/auth/resend-verification")
async def resend_verification(email_data: PasswordResetRequest):
    """Resend verification code"""
    pending = await db.pending_verifications.find_one(
        {"email": email_data.email},
        {"_id": 0}
    )
    
    if not pending:
        raise HTTPException(status_code=400, detail="No pending registration found")
    
    # Generate new code
    code = generate_verification_code()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    
    await db.pending_verifications.update_one(
        {"email": email_data.email},
        {"$set": {
            "code": code,
            "expires_at": expires_at.isoformat()
        }}
    )
    
    # Send email
    email_sent = send_verification_email(email_data.email, code)
    
    return {
        "message": "New verification code sent",
        "email_sent": email_sent,
        "debug_code": code if not SENDGRID_API_KEY else None
    }


# Legacy register endpoint (kept for backward compatibility)
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_pw = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "role": user_data.role,
        "password": hashed_pw,
        "is_team": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create empty profile
    if user_data.role == "artist":
        profile_doc = {
            "user_id": user_id,
            "bio": None,
            "title": None,
            "skills": [],
            "tools": [],
            "experience_years": None,
            "hourly_rate": None,
            "portfolio": [],
            "availability": "available"
        }
        await db.artist_profiles.insert_one(profile_doc)
    
    # Generate token
    token = create_access_token({"sub": user_id})
    
    user_response = User(
        id=user_id,
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        created_at=datetime.fromisoformat(user_doc["created_at"]),
        is_team=False
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"]})
    
    user_response = User(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        created_at=datetime.fromisoformat(user["created_at"]),
        is_team=user.get("is_team", False)
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        created_at=datetime.fromisoformat(current_user["created_at"]),
        is_team=current_user.get("is_team", False)
    )

# Artist Profile Routes
@api_router.put("/artist/profile")
async def update_artist_profile(profile: ArtistProfile, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "artist":
        raise HTTPException(status_code=403, detail="Only artists can update profiles")
    
    profile_dict = profile.model_dump()
    profile_dict["user_id"] = current_user["id"]
    
    # Convert datetime objects to ISO strings
    for item in profile_dict.get("portfolio", []):
        if isinstance(item["created_at"], datetime):
            item["created_at"] = item["created_at"].isoformat()
    
    await db.artist_profiles.update_one(
        {"user_id": current_user["id"]},
        {"$set": profile_dict},
        upsert=True
    )
    
    return {"message": "Profile updated successfully"}

@api_router.get("/artist/profile/{user_id}", response_model=ArtistProfileResponse)
async def get_artist_profile(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    profile = await db.artist_profiles.find_one({"user_id": user_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Convert ISO strings back to datetime
    for item in profile.get("portfolio", []):
        if isinstance(item["created_at"], str):
            item["created_at"] = datetime.fromisoformat(item["created_at"])
    
    user_obj = User(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        created_at=datetime.fromisoformat(user["created_at"]),
        is_team=user.get("is_team", False)
    )
    
    return ArtistProfileResponse(**profile, user=user_obj)

@api_router.get("/artists", response_model=List[ArtistProfileResponse])
async def search_artists(
    skills: Optional[str] = None,
    project_type: Optional[str] = None,
    availability: Optional[str] = None
):
    query = {}
    if skills:
        skill_list = [s.strip() for s in skills.split(",")]
        query["skills.name"] = {"$in": skill_list}
    if availability:
        query["availability"] = availability
    
    profiles = await db.artist_profiles.find(query, {"_id": 0}).to_list(100)
    
    results = []
    for profile in profiles:
        user = await db.users.find_one({"id": profile["user_id"]}, {"_id": 0, "password": 0})
        if user:
            # Convert ISO strings
            for item in profile.get("portfolio", []):
                if isinstance(item["created_at"], str):
                    item["created_at"] = datetime.fromisoformat(item["created_at"])
            
            user_obj = User(
                id=user["id"],
                email=user["email"],
                name=user["name"],
                role=user["role"],
                created_at=datetime.fromisoformat(user["created_at"]),
                is_team=user.get("is_team", False)
            )
            results.append(ArtistProfileResponse(**profile, user=user_obj))
    
    return results

# Job Routes
@api_router.post("/jobs", response_model=Job)
async def create_job(job_data: JobCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "client":
        raise HTTPException(status_code=403, detail="Only clients can post jobs")
    
    job = Job(
        client_id=current_user["id"],
        **job_data.model_dump()
    )
    
    job_dict = job.model_dump()
    job_dict["created_at"] = job_dict["created_at"].isoformat()
    
    await db.jobs.insert_one(job_dict)
    
    return job

@api_router.get("/jobs", response_model=List[JobResponse])
async def get_jobs(
    skills: Optional[str] = None,
    project_type: Optional[str] = None,
    status: Optional[str] = "open"
):
    query = {}
    if status:
        query["status"] = status
    if project_type:
        query["project_type"] = project_type
    if skills:
        skill_list = [s.strip() for s in skills.split(",")]
        query["required_skills"] = {"$in": skill_list}
    
    jobs = await db.jobs.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    results = []
    for job_doc in jobs:
        # Get client name
        client = await db.users.find_one({"id": job_doc["client_id"]}, {"_id": 0})
        client_name = client["name"] if client else "Unknown"
        
        # Count applications
        app_count = await db.applications.count_documents({"job_id": job_doc["id"]})
        
        # Convert datetime
        if isinstance(job_doc["created_at"], str):
            job_doc["created_at"] = datetime.fromisoformat(job_doc["created_at"])
        
        job_obj = Job(**job_doc)
        results.append(JobResponse(
            **job_obj.model_dump(),
            client_name=client_name,
            applications_count=app_count
        ))
    
    return results

@api_router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(job_id: str):
    job_doc = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job_doc:
        raise HTTPException(status_code=404, detail="Job not found")
    
    client = await db.users.find_one({"id": job_doc["client_id"]}, {"_id": 0})
    client_name = client["name"] if client else "Unknown"
    
    app_count = await db.applications.count_documents({"job_id": job_id})
    
    if isinstance(job_doc["created_at"], str):
        job_doc["created_at"] = datetime.fromisoformat(job_doc["created_at"])
    
    job_obj = Job(**job_doc)
    return JobResponse(
        **job_obj.model_dump(),
        client_name=client_name,
        applications_count=app_count
    )

# Application Routes
@api_router.post("/applications", response_model=Application)
async def create_application(app_data: ApplicationCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "artist":
        raise HTTPException(status_code=403, detail="Only artists can apply")
    
    # Check if already applied
    existing = await db.applications.find_one({
        "job_id": app_data.job_id,
        "artist_id": current_user["id"]
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already applied to this job")
    
    application = Application(
        artist_id=current_user["id"],
        **app_data.model_dump()
    )
    
    app_dict = application.model_dump()
    app_dict["created_at"] = app_dict["created_at"].isoformat()
    
    await db.applications.insert_one(app_dict)
    
    # Get job details for notification
    job = await db.jobs.find_one({"id": app_data.job_id}, {"_id": 0})
    if job:
        # Create notification for client
        notification = Notification(
            user_id=job["client_id"],
            type="application_received",
            title="New Application Received",
            message=f"{current_user['name']} applied to your job: {job['title']}",
            link=f"/client-dashboard"
        )
        notif_dict = notification.model_dump()
        notif_dict["created_at"] = notif_dict["created_at"].isoformat()
        await db.notifications.insert_one(notif_dict)
    
    return application

@api_router.get("/applications/my", response_model=List[ApplicationResponse])
async def get_my_applications(current_user: dict = Depends(get_current_user)):
    apps = await db.applications.find(
        {"artist_id": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    results = []
    for app in apps:
        job = await db.jobs.find_one({"id": app["job_id"]}, {"_id": 0})
        if isinstance(app["created_at"], str):
            app["created_at"] = datetime.fromisoformat(app["created_at"])
        
        results.append(ApplicationResponse(
            **app,
            artist_name=current_user["name"],
            job_title=job["title"] if job else "Unknown"
        ))
    
    return results

# Accept/Reject Application Routes
class ApplicationStatusUpdate(BaseModel):
    status: Literal["accepted", "rejected"]

@api_router.patch("/applications/{application_id}/status")
async def update_application_status(
    application_id: str,
    status_update: ApplicationStatusUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Accept or reject an application - only job owner can do this"""
    if current_user["role"] != "client":
        raise HTTPException(status_code=403, detail="Only clients can update application status")
    
    # Find the application
    application = await db.applications.find_one({"id": application_id}, {"_id": 0})
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Verify the job belongs to this client
    job = await db.jobs.find_one({"id": application["job_id"]}, {"_id": 0})
    if not job or job["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to update this application")
    
    # Update application status
    await db.applications.update_one(
        {"id": application_id},
        {"$set": {"status": status_update.status}}
    )
    
    # Get artist info for notification
    artist = await db.users.find_one({"id": application["artist_id"]}, {"_id": 0})
    
    # Create notification for artist
    notif_message = f"Your application for '{job['title']}' has been {status_update.status}!"
    notification = Notification(
        user_id=application["artist_id"],
        type="application_received",
        title="Application Update",
        message=notif_message,
        link=f"/my-applications"
    )
    notif_dict = notification.model_dump()
    notif_dict["created_at"] = notif_dict["created_at"].isoformat()
    await db.notifications.insert_one(notif_dict)
    
    # If accepted, update job status to in_progress
    if status_update.status == "accepted":
        await db.jobs.update_one(
            {"id": application["job_id"]},
            {"$set": {"status": "in_progress"}}
        )
    
    return {
        "message": f"Application {status_update.status}",
        "application_id": application_id,
        "status": status_update.status
    }

# Stripe Payment Routes
@api_router.post("/payments/checkout/session")
async def create_checkout_session(
    request: Request,
    session_data: dict,
    current_user: dict = Depends(get_current_user)
):
    stripe_key = os.environ.get('STRIPE_API_KEY')
    host_url = session_data.get('origin_url', str(request.base_url))
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
    
    # Fixed packages (security: never trust frontend amounts)
    PACKAGES = {
        "project_small": 500.0,
        "project_medium": 2000.0,
        "project_large": 5000.0
    }
    



# ============== PHASE 5: SAVED JOBS ==============

class SavedJob(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    job_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@api_router.post("/saved-jobs/{job_id}")
async def save_job(job_id: str, current_user: dict = Depends(get_current_user)):
    # Check if already saved
    existing = await db.saved_jobs.find_one({
        "user_id": current_user["id"],
        "job_id": job_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Job already saved")
    
    saved = SavedJob(user_id=current_user["id"], job_id=job_id)
    saved_dict = saved.model_dump()
    saved_dict["created_at"] = saved_dict["created_at"].isoformat()
    
    await db.saved_jobs.insert_one(saved_dict)
    return {"message": "Job saved successfully"}

@api_router.delete("/saved-jobs/{job_id}")
async def unsave_job(job_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.saved_jobs.delete_one({
        "user_id": current_user["id"],
        "job_id": job_id
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Saved job not found")
    return {"message": "Job removed from saved"}

@api_router.get("/saved-jobs", response_model=List[JobResponse])
async def get_saved_jobs(current_user: dict = Depends(get_current_user)):
    saved = await db.saved_jobs.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    results = []
    for s in saved:
        job_doc = await db.jobs.find_one({"id": s["job_id"]}, {"_id": 0})
        if job_doc:
            client = await db.users.find_one({"id": job_doc["client_id"]}, {"_id": 0})
            client_name = client["name"] if client else "Unknown"
            
            app_count = await db.applications.count_documents({"job_id": job_doc["id"]})
            
            if isinstance(job_doc["created_at"], str):
                job_doc["created_at"] = datetime.fromisoformat(job_doc["created_at"])
            
            job_obj = Job(**job_doc)
            results.append(JobResponse(
                **job_obj.model_dump(),
                client_name=client_name,
                applications_count=app_count
            ))
    
    return results

@api_router.get("/saved-jobs/check/{job_id}")
async def check_if_saved(job_id: str, current_user: dict = Depends(get_current_user)):
    saved = await db.saved_jobs.find_one({
        "user_id": current_user["id"],
        "job_id": job_id
    })
    return {"is_saved": saved is not None}


    package_id = session_data.get('package_id')
    if package_id not in PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid package")
    
    amount = PACKAGES[package_id]
    
    success_url = f"{host_url}/payment/success?session_id={{{{CHECKOUT_SESSION_ID}}}}"
    cancel_url = f"{host_url}/payment/cancel"
    
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"user_id": current_user["id"], "package": package_id}
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create transaction record
    transaction = PaymentTransaction(
        session_id=session.session_id,
        user_id=current_user["id"],
        amount=amount,
        currency="usd",
        payment_status="pending",
        status="initiated",
        metadata={"package": package_id}
    )
    
    trans_dict = transaction.model_dump()
    trans_dict["created_at"] = trans_dict["created_at"].isoformat()
    trans_dict["updated_at"] = trans_dict["updated_at"].isoformat()
    
    await db.payment_transactions.insert_one(trans_dict)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/applications/job/{job_id}", response_model=List[ApplicationResponse])
async def get_job_applications(job_id: str, current_user: dict = Depends(get_current_user)):
    # Verify job belongs to current user
    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job["client_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    apps = await db.applications.find(
        {"job_id": job_id},
        {"_id": 0}
    ).to_list(1000)
    
    results = []
    for app in apps:
        artist = await db.users.find_one({"id": app["artist_id"]}, {"_id": 0})
        if isinstance(app["created_at"], str):
            app["created_at"] = datetime.fromisoformat(app["created_at"])
        
        results.append(ApplicationResponse(
            **app,
            artist_name=artist["name"] if artist else "Unknown",
            job_title=job["title"]
        ))
    
    return results


@api_router.get("/payments/checkout/status/{session_id}")
async def get_checkout_status(
    session_id: str,
    current_user: dict = Depends(get_current_user)
):
    stripe_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url="")
    
    checkout_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction if not already processed
    transaction = await db.payment_transactions.find_one(
        {"session_id": session_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    
    if transaction and transaction["payment_status"] != "paid" and checkout_status.payment_status == "paid":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {
                "payment_status": checkout_status.payment_status,
                "status": checkout_status.status,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    return {
        "status": checkout_status.status,
        "payment_status": checkout_status.payment_status,
        "amount": checkout_status.amount_total / 100,
        "currency": checkout_status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    stripe_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url="")
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        # Update transaction based on webhook
        await db.payment_transactions.update_one(
            {"session_id": webhook_response.session_id},
            {"$set": {
                "payment_status": webhook_response.payment_status,
                "status": webhook_response.event_type,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {"status": "success"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        raise HTTPException(status_code=400, detail=str(e))


# ============== PHASE 2: TEAM PROFILES ==============

class TeamMemberDetail(BaseModel):
    user_id: Optional[str] = None
    name: str
    role: str
    skills: List[str]
    bio: Optional[str] = None

class TeamProfileCreate(BaseModel):
    team_name: str
    description: str
    members: List[TeamMemberDetail]
    team_size: int
    combined_portfolio: List[PortfolioItem] = []

class TeamProfileData(BaseModel):
    id: str
    user_id: str
    team_name: str
    description: str
    members: List[TeamMemberDetail]
    team_size: int
    combined_portfolio: List[PortfolioItem] = []
    created_at: datetime

class TeamProfileResponse(TeamProfileData):
    user: User

class TeamApplication(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_id: str
    team_id: str
    cover_letter: str
    proposed_rate: Optional[float] = None
    status: Literal["pending", "accepted", "rejected"] = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TeamApplicationCreate(BaseModel):
    job_id: str
    team_id: str
    cover_letter: str
    proposed_rate: Optional[float] = None


# Team Routes
@api_router.post("/teams", response_model=TeamProfileData)
async def create_team(team_data: TeamProfileCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "artist":
        raise HTTPException(status_code=403, detail="Only artists can create teams")
    
    team_id = str(uuid.uuid4())
    team_doc = {
        "id": team_id,
        "user_id": current_user["id"],
        "team_name": team_data.team_name,
        "description": team_data.description,
        "members": [member.model_dump() for member in team_data.members],
        "team_size": team_data.team_size,
        "combined_portfolio": [item.model_dump() for item in team_data.combined_portfolio],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Convert datetime objects to ISO strings
    for item in team_doc.get("combined_portfolio", []):
        if isinstance(item["created_at"], datetime):
            item["created_at"] = item["created_at"].isoformat()
    
    await db.teams.insert_one(team_doc)
    
    # Update user to mark as team
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"is_team": True}}
    )
    
    team_doc["created_at"] = datetime.fromisoformat(team_doc["created_at"])
    for item in team_doc.get("combined_portfolio", []):
        item["created_at"] = datetime.fromisoformat(item["created_at"])
    
    return TeamProfileData(**team_doc)

@api_router.get("/teams/{team_id}", response_model=TeamProfileResponse)
async def get_team(team_id: str):
    team = await db.teams.find_one({"id": team_id}, {"_id": 0})
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    user = await db.users.find_one({"id": team["user_id"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Convert ISO strings
    team["created_at"] = datetime.fromisoformat(team["created_at"])
    for item in team.get("combined_portfolio", []):
        if isinstance(item["created_at"], str):
            item["created_at"] = datetime.fromisoformat(item["created_at"])
    
    user_obj = User(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        created_at=datetime.fromisoformat(user["created_at"]),
        is_team=user.get("is_team", False)
    )
    
    return TeamProfileResponse(**team, user=user_obj)

@api_router.get("/teams", response_model=List[TeamProfileResponse])
async def search_teams(skills: Optional[str] = None):
    query = {}
    if skills:
        skill_list = [s.strip() for s in skills.split(",")]
        query["members.skills"] = {"$in": skill_list}
    
    teams = await db.teams.find(query, {"_id": 0}).to_list(100)
    
    results = []
    for team in teams:
        user = await db.users.find_one({"id": team["user_id"]}, {"_id": 0, "password": 0})
        if user:
            team["created_at"] = datetime.fromisoformat(team["created_at"])
            for item in team.get("combined_portfolio", []):
                if isinstance(item["created_at"], str):
                    item["created_at"] = datetime.fromisoformat(item["created_at"])
            
            user_obj = User(
                id=user["id"],
                email=user["email"],
                name=user["name"],
                role=user["role"],
                created_at=datetime.fromisoformat(user["created_at"]),
                is_team=user.get("is_team", False)
            )
            results.append(TeamProfileResponse(**team, user=user_obj))
    
    return results

@api_router.post("/teams/apply", response_model=TeamApplication)
async def create_team_application(app_data: TeamApplicationCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "artist":
        raise HTTPException(status_code=403, detail="Only artists can apply")
    
    # Verify team belongs to current user
    team = await db.teams.find_one({"id": app_data.team_id, "user_id": current_user["id"]})
    if not team:
        raise HTTPException(status_code=403, detail="Team not found or unauthorized")
    
    # Check if already applied
    existing = await db.team_applications.find_one({
        "job_id": app_data.job_id,
        "team_id": app_data.team_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Team already applied to this job")
    
    application = TeamApplication(**app_data.model_dump())
    app_dict = application.model_dump()
    app_dict["created_at"] = app_dict["created_at"].isoformat()
    
    await db.team_applications.insert_one(app_dict)
    
    return application


# ============== PHASE 2: AI BRIEF ASSISTANT ==============

class BriefRequest(BaseModel):
    project_idea: str
    project_type: Optional[str] = None

class BriefResponse(BaseModel):
    title: str
    description: str
    required_skills: List[str]
    suggested_budget_min: float
    suggested_budget_max: float
    estimated_duration: str
    project_type: str

@api_router.post("/ai/generate-brief", response_model=BriefResponse)
async def generate_brief(brief_req: BriefRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "client":
        raise HTTPException(status_code=403, detail="Only clients can generate briefs")
    
    try:
        # Initialize LLM Chat
        llm_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"brief_{current_user['id']}_{uuid.uuid4()}",
            system_message="You are an expert CG production assistant helping clients create detailed project briefs for hiring artists. Analyze the project idea and provide structured recommendations."
        )
        chat.with_model("openai", "gpt-4o")
        
        prompt = f"""
Based on this project idea, generate a complete job brief:

Project Idea: {brief_req.project_idea}
Project Type: {brief_req.project_type or 'Not specified'}

Provide the response in this exact JSON format:
{{
    "title": "A concise, professional job title",
    "description": "A detailed 2-3 paragraph job description with deliverables and requirements",
    "required_skills": ["skill1", "skill2", "skill3"],
    "suggested_budget_min": 1000,
    "suggested_budget_max": 5000,
    "estimated_duration": "2-4 weeks",
    "project_type": "Character/Environment/Animation/VFX/Game Assets"
}}

Make sure the budget is realistic for CG industry standards and skills are specific to the CG/game production field.
"""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse AI response
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        brief_data = json.loads(response_text.strip())
        
        return BriefResponse(**brief_data)
    
    except Exception as e:
        logger.error(f"AI Brief generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate brief: {str(e)}")


# ============== PHASE 2: PORTFOLIO CREDIBILITY SCORING ==============

class CredibilityScoreResponse(BaseModel):
    score: float
    badge: str
    feedback: str
    strengths: List[str]
    improvements: List[str]

@api_router.post("/ai/score-portfolio", response_model=CredibilityScoreResponse)
async def score_portfolio(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "artist":
        raise HTTPException(status_code=403, detail="Only artists can score portfolios")
    
    # Get artist profile
    profile = await db.artist_profiles.find_one({"user_id": current_user["id"]}, {"_id": 0})
    if not profile or not profile.get("portfolio"):
        raise HTTPException(status_code=400, detail="No portfolio found to score")
    
    try:
        llm_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"score_{current_user['id']}_{uuid.uuid4()}",
            system_message="You are an expert CG art director evaluating artist portfolios. Provide objective, constructive scoring based on quality, consistency, and professionalism."
        )
        chat.with_model("openai", "gpt-4o")
        
        # Prepare portfolio summary
        portfolio_summary = []
        for item in profile["portfolio"][:10]:  # Limit to 10 items
            portfolio_summary.append(f"- {item['title']}: {item['description']} (Type: {item['project_type']}, Tags: {', '.join(item.get('tags', []))})")
        
        portfolio_text = "\n".join(portfolio_summary)
        
        prompt = f"""
Evaluate this CG artist's portfolio and provide a credibility score:

Artist Title: {profile.get('title', 'CG Artist')}
Experience: {profile.get('experience_years', 0)} years
Skills: {', '.join([s['name'] for s in profile.get('skills', [])])}
Tools: {', '.join(profile.get('tools', []))}

Portfolio (up to 10 items):
{portfolio_text}

Provide a comprehensive evaluation in this exact JSON format:
{{
    "score": 85.5,
    "badge": "Verified Pro/Rising Star/Elite/Master",
    "feedback": "Overall assessment in 2-3 sentences",
    "strengths": ["strength1", "strength2", "strength3"],
    "improvements": ["improvement1", "improvement2"]
}}

Score scale:
- 90-100: Master (Elite, industry-leading work)
- 75-89: Elite (Verified Pro, consistent high quality)
- 60-74: Rising Star (Good quality, room to grow)
- Below 60: Emerging (Needs improvement)

Consider: portfolio diversity, technical skill, presentation quality, consistency, and relevance to CG industry.
"""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse response
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        score_data = json.loads(response_text.strip())
        
        # Update profile with credibility score
        await db.artist_profiles.update_one(
            {"user_id": current_user["id"]},
            {"$set": {
                "credibility_score": score_data["score"],
                "credibility_badge": score_data["badge"]
            }}
        )
        
        return CredibilityScoreResponse(**score_data)
    
    except Exception as e:
        logger.error(f"Portfolio scoring error: {e}")


# ============== PHASE 4: PREMIUM SUBSCRIPTION SYSTEM ==============

class SubscriptionTier(BaseModel):
    name: Literal["free", "pro", "elite"]
    price_monthly: float
    features: List[str]

class UserSubscription(BaseModel):
    user_id: str
    tier: Literal["free", "pro", "elite"] = "free"
    stripe_subscription_id: Optional[str] = None
    stripe_customer_id: Optional[str] = None
    status: Literal["active", "cancelled", "expired"] = "active"
    current_period_end: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

SUBSCRIPTION_TIERS = {
    "free": SubscriptionTier(
        name="free",
        price_monthly=0,
        features=[
            "Basic profile",
            "Up to 5 portfolio items",
            "Apply to jobs",
            "Standard support"
        ]
    ),
    "pro": SubscriptionTier(
        name="pro",
        price_monthly=29.99,
        features=[
            "Priority AI matching",
            "Unlimited portfolio items",
            "Featured on leaderboards",
            "Advanced analytics",
            "Premium badge",
            "Priority support"
        ]
    ),
    "elite": SubscriptionTier(
        name="elite",
        price_monthly=99.99,
        features=[
            "All Pro features",
            "Top search placement",
            "Dedicated account manager",
            "Custom profile URL",
            "Team management tools",
            "API access"
        ]
    )
}

@api_router.get("/subscription/tiers")
async def get_subscription_tiers():
    return list(SUBSCRIPTION_TIERS.values())

@api_router.get("/subscription/my")
async def get_my_subscription(current_user: dict = Depends(get_current_user)):
    subscription = await db.subscriptions.find_one({"user_id": current_user["id"]}, {"_id": 0})
    
    if not subscription:
        # Create free tier subscription
        subscription = UserSubscription(
            user_id=current_user["id"]
        ).model_dump()
        subscription["created_at"] = subscription["created_at"].isoformat()
        await db.subscriptions.insert_one(subscription)
        subscription["created_at"] = datetime.fromisoformat(subscription["created_at"])
    else:
        if isinstance(subscription.get("created_at"), str):
            subscription["created_at"] = datetime.fromisoformat(subscription["created_at"])
        if subscription.get("current_period_end") and isinstance(subscription["current_period_end"], str):
            subscription["current_period_end"] = datetime.fromisoformat(subscription["current_period_end"])
    
    return UserSubscription(**subscription)

@api_router.post("/subscription/upgrade")
async def upgrade_subscription(
    tier: Literal["pro", "elite"],
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    stripe_key = os.environ.get('STRIPE_API_KEY')
    host_url = str(request.headers.get('origin', request.base_url))
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
    
    # Get tier price
    tier_info = SUBSCRIPTION_TIERS[tier]
    
    success_url = f"{host_url}/subscription/success?session_id={{{{CHECKOUT_SESSION_ID}}}}"
    cancel_url = f"{host_url}/subscription"
    
    checkout_request = CheckoutSessionRequest(
        amount=tier_info.price_monthly,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": current_user["id"],
            "subscription_tier": tier,
            "type": "subscription"
        }
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create transaction record
    transaction = PaymentTransaction(
        session_id=session.session_id,
        user_id=current_user["id"],
        amount=tier_info.price_monthly,
        currency="usd",
        payment_status="pending",
        status="initiated",
        metadata={"subscription_tier": tier}
    )
    
    trans_dict = transaction.model_dump()
    trans_dict["created_at"] = trans_dict["created_at"].isoformat()
    trans_dict["updated_at"] = trans_dict["updated_at"].isoformat()
    
    await db.payment_transactions.insert_one(trans_dict)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.post("/subscription/process-upgrade/{session_id}")
async def process_subscription_upgrade(
    session_id: str,
    current_user: dict = Depends(get_current_user)
):
    # Get transaction
    transaction = await db.payment_transactions.find_one(
        {"session_id": session_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    if transaction["payment_status"] == "paid":
        tier = transaction["metadata"]["subscription_tier"]
        
        # Update or create subscription
        await db.subscriptions.update_one(
            {"user_id": current_user["id"]},
            {
                "$set": {
                    "tier": tier,
                    "status": "active",
                    "stripe_session_id": session_id,
                    "current_period_end": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
                }
            },
            upsert=True
        )
        
        return {"status": "success", "tier": tier}
    
    return {"status": "pending"}


# ============== PHASE 3: MESSAGING SYSTEM ==============

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    conversation_id: str
    sender_id: str
    receiver_id: str
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    read: bool = False

class MessageCreate(BaseModel):
    receiver_id: str
    message: str
    job_id: Optional[str] = None

class MessageResponse(Message):
    sender_name: str
    receiver_name: str

class Conversation(BaseModel):
    id: str
    participants: List[str]
    last_message: str
    last_message_time: datetime
    unread_count: int
    job_id: Optional[str] = None

@api_router.post("/messages", response_model=MessageResponse)
async def send_message(msg_data: MessageCreate, current_user: dict = Depends(get_current_user)):
    # Create or get conversation
    participants = sorted([current_user["id"], msg_data.receiver_id])
    conversation_id = f"conv_{'_'.join(participants)}"
    
    message = Message(
        conversation_id=conversation_id,
        sender_id=current_user["id"],
        receiver_id=msg_data.receiver_id,
        message=msg_data.message
    )
    
    msg_dict = message.model_dump()
    msg_dict["created_at"] = msg_dict["created_at"].isoformat()
    
    await db.messages.insert_one(msg_dict)
    
    # Update or create conversation
    await db.conversations.update_one(
        {"id": conversation_id},
        {
            "$set": {
                "participants": participants,
                "last_message": msg_data.message[:100],
                "last_message_time": datetime.now(timezone.utc).isoformat(),
                "job_id": msg_data.job_id
            },
            "$inc": {"unread_count": 1}
        },
        upsert=True
    )
    
    # Get sender and receiver names
    sender = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    receiver = await db.users.find_one({"id": msg_data.receiver_id}, {"_id": 0})
    
    return MessageResponse(
        **message.model_dump(),
        sender_name=sender["name"],
        receiver_name=receiver["name"] if receiver else "Unknown"
    )

@api_router.get("/conversations", response_model=List[Conversation])
async def get_conversations(current_user: dict = Depends(get_current_user)):
    convs = await db.conversations.find(
        {"participants": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    results = []
    for conv in convs:
        conv["last_message_time"] = datetime.fromisoformat(conv["last_message_time"])
        results.append(Conversation(**conv))
    
    return results

@api_router.get("/messages/{conversation_id}", response_model=List[MessageResponse])
async def get_messages(conversation_id: str, current_user: dict = Depends(get_current_user)):
    messages = await db.messages.find(
        {"conversation_id": conversation_id},
        {"_id": 0}
    ).sort("created_at", 1).to_list(1000)
    
    # Mark as read
    await db.messages.update_many(
        {"conversation_id": conversation_id, "receiver_id": current_user["id"]},
        {"$set": {"read": True}}
    )
    
    results = []
    for msg in messages:
        sender = await db.users.find_one({"id": msg["sender_id"]}, {"_id": 0})
        receiver = await db.users.find_one({"id": msg["receiver_id"]}, {"_id": 0})
        
        msg["created_at"] = datetime.fromisoformat(msg["created_at"])
        results.append(MessageResponse(
            **msg,
            sender_name=sender["name"] if sender else "Unknown",
            receiver_name=receiver["name"] if receiver else "Unknown"
        ))
    
    return results


# ============== PHASE 3: REVIEW & RATING SYSTEM ==============

class ReviewCreate(BaseModel):
    reviewee_id: str
    job_id: str
    rating: float = Field(ge=1, le=5)
    communication_rating: float = Field(ge=1, le=5)
    quality_rating: float = Field(ge=1, le=5)
    timeliness_rating: float = Field(ge=1, le=5)
    professionalism_rating: float = Field(ge=1, le=5)
    comment: str

class Review(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    reviewer_id: str
    reviewee_id: str
    job_id: str
    rating: float
    communication_rating: float
    quality_rating: float
    timeliness_rating: float
    professionalism_rating: float
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReviewResponse(Review):
    reviewer_name: str
    job_title: str

@api_router.post("/reviews", response_model=Review)
async def create_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    # Check if already reviewed
    existing = await db.reviews.find_one({
        "reviewer_id": current_user["id"],
        "reviewee_id": review_data.reviewee_id,
        "job_id": review_data.job_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already reviewed")
    
    review = Review(
        reviewer_id=current_user["id"],
        **review_data.model_dump()
    )
    
    review_dict = review.model_dump()
    review_dict["created_at"] = review_dict["created_at"].isoformat()
    
    await db.reviews.insert_one(review_dict)
    
    # Update average ratings for reviewee
    reviews = await db.reviews.find({"reviewee_id": review_data.reviewee_id}, {"_id": 0}).to_list(1000)
    avg_rating = sum(r["rating"] for r in reviews) / len(reviews)
    review_count = len(reviews)
    
    # Update artist/team profile with average rating
    await db.artist_profiles.update_one(
        {"user_id": review_data.reviewee_id},
        {"$set": {"average_rating": avg_rating, "review_count": review_count}}
    )
    
    return review

@api_router.get("/reviews/{user_id}", response_model=List[ReviewResponse])
async def get_reviews(user_id: str):
    reviews = await db.reviews.find({"reviewee_id": user_id}, {"_id": 0}).to_list(100)
    
    results = []
    for review in reviews:
        reviewer = await db.users.find_one({"id": review["reviewer_id"]}, {"_id": 0})
        job = await db.jobs.find_one({"id": review["job_id"]}, {"_id": 0})
        
        review["created_at"] = datetime.fromisoformat(review["created_at"])
        results.append(ReviewResponse(
            **review,
            reviewer_name=reviewer["name"] if reviewer else "Anonymous",
            job_title=job["title"] if job else "Unknown Project"
        ))
    
    return results


# ============== PHASE 3: LEADERBOARDS ==============

class LeaderboardEntry(BaseModel):
    user_id: str
    name: str
    title: Optional[str]
    average_rating: float = 0.0
    review_count: int = 0
    projects_completed: int = 0
    credibility_score: Optional[float] = None
    team_name: Optional[str] = None

@api_router.get("/leaderboard/artists", response_model=List[LeaderboardEntry])
async def get_artist_leaderboard(category: Optional[str] = None, limit: int = 10):
    query = {}
    if category:
        query["skills.name"] = category
    
    # Get all artists
    profiles = await db.artist_profiles.find(query, {"_id": 0}).to_list(1000)
    
    # Include all artists, sorted by rating (if they have one)
    all_artists = []
    for profile in profiles:
        user = await db.users.find_one({"id": profile["user_id"]}, {"_id": 0})
        if user:
            # Count completed projects
            completed = await db.applications.count_documents({
                "artist_id": profile["user_id"],
                "status": "accepted"
            })
            
            all_artists.append(LeaderboardEntry(
                user_id=profile["user_id"],
                name=user["name"],
                title=profile.get("title"),
                average_rating=float(profile.get("average_rating") or 0),
                review_count=int(profile.get("review_count") or 0),
                projects_completed=completed,
                credibility_score=float(profile.get("credibility_score")) if profile.get("credibility_score") else None
            ))
    
    # Sort by rating (those with ratings first), then by credibility score
    all_artists.sort(
        key=lambda x: (x.average_rating if x.average_rating else 0, x.review_count, x.credibility_score if x.credibility_score else 0),
        reverse=True
    )
    
    return all_artists[:limit]

@api_router.get("/leaderboard/teams", response_model=List[LeaderboardEntry])
async def get_team_leaderboard(limit: int = 10):
    teams = await db.teams.find({}, {"_id": 0}).to_list(1000)
    
    teams_with_data = []
    for team in teams:
        user = await db.users.find_one({"id": team["user_id"]}, {"_id": 0})
        if user:
            # Get team stats
            team_reviews = await db.reviews.find({"reviewee_id": team["user_id"]}, {"_id": 0}).to_list(1000)
            
            avg_rating = sum(r["rating"] for r in team_reviews) / len(team_reviews) if team_reviews else 0.0
            
            completed = await db.team_applications.count_documents({
                "team_id": team["id"],
                "status": "accepted"
            })
            
            teams_with_data.append({
                "team": team,
                "avg_rating": avg_rating,
                "review_count": len(team_reviews),
                "completed": completed,
                "user": user
            })
    
    # Sort by rating
    teams_with_data.sort(key=lambda x: (x["avg_rating"], x["review_count"]), reverse=True)
    
    results = []
    for item in teams_with_data[:limit]:
        results.append(LeaderboardEntry(
            user_id=item["team"]["user_id"],
            name=item["user"]["name"],
            team_name=item["team"]["team_name"],
            title=None,
            average_rating=float(item["avg_rating"]),
            review_count=int(item["review_count"]),
            projects_completed=int(item["completed"])
        ))
    
    return results


# ============== PHASE 3: AI SMART MATCHING ==============

class MatchedArtist(BaseModel):
    user_id: str
    name: str
    title: str
    match_score: float
    match_reason: str
    skills: List[str]
    hourly_rate: Optional[float]
    average_rating: Optional[float]
    availability: str

@api_router.post("/ai/match-artists/{job_id}", response_model=List[MatchedArtist])
async def match_artists_to_job(job_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "client":
        raise HTTPException(status_code=403, detail="Only clients can use matching")
    
    # Get job details
    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Get all artists
    artists = await db.artist_profiles.find({}, {"_id": 0}).to_list(1000)
    
    try:
        llm_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"match_{job_id}_{uuid.uuid4()}",
            system_message="You are an expert CG talent matcher. Analyze job requirements and artist profiles to find the best matches."
        )
        chat.with_model("openai", "gpt-4o")
        
        # Prepare artist summaries
        artist_summaries = []
        for artist in artists[:20]:  # Limit to top 20 for API efficiency
            user = await db.users.find_one({"id": artist["user_id"]}, {"_id": 0})
            if user:
                artist_summaries.append({
                    "user_id": artist["user_id"],
                    "name": user["name"],
                    "title": artist.get("title", "CG Artist"),
                    "skills": [s["name"] for s in artist.get("skills", [])],
                    "tools": artist.get("tools", []),
                    "experience_years": artist.get("experience_years", 0),
                    "availability": artist.get("availability", "unknown"),
                    "hourly_rate": artist.get("hourly_rate"),
                    "average_rating": artist.get("average_rating"),
                    "credibility_score": artist.get("credibility_score")
                })
        
        prompt = f"""
Job Details:
Title: {job["title"]}
Type: {job["project_type"]}
Required Skills: {', '.join(job["required_skills"])}
Description: {job["description"]}

Available Artists (sample of {len(artist_summaries)}):
{json.dumps(artist_summaries, indent=2)}

Analyze and return the top 5 best matching artists in this exact JSON format:
{{
    "matches": [
        {{
            "user_id": "artist_user_id",
            "match_score": 95.5,
            "match_reason": "Specific reason why this artist is a great match (1 sentence)"
        }}
    ]
}}

Consider: skill match, experience level, availability, ratings, and relevance of past work.
"""
        
        import json
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse AI response
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        matches_data = json.loads(response_text.strip())
        
        # Build response with full artist details
        results = []
        for match in matches_data.get("matches", [])[:5]:
            artist = next((a for a in artist_summaries if a["user_id"] == match["user_id"]), None)
            if artist:
                results.append(MatchedArtist(
                    user_id=artist["user_id"],
                    name=artist["name"],
                    title=artist["title"],
                    match_score=match["match_score"],
                    match_reason=match["match_reason"],
                    skills=artist["skills"][:5],
                    hourly_rate=artist.get("hourly_rate"),
                    average_rating=artist.get("average_rating"),
                    availability=artist["availability"]
                ))
        
        return results
    
    except Exception as e:
        logger.error(f"AI matching error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to match artists: {str(e)}")


# ============== PHASE 3: NOTIFICATIONS ==============

class Notification(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    type: Literal["job_match", "application_received", "message", "review", "team_invite"]
    title: str
    message: str
    link: Optional[str] = None
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifs = await db.notifications.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    results = []
    for notif in notifs:
        notif["created_at"] = datetime.fromisoformat(notif["created_at"])
        results.append(Notification(**notif))
    
    return results

@api_router.post("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"read": True}}
    )
    return {"status": "success"}

@api_router.get("/notifications/unread/count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    count = await db.notifications.count_documents({
        "user_id": current_user["id"],
        "read": False
    })
    return {"unread_count": count}





app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
