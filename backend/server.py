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
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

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

# Auth Routes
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
