from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import jwt
from passlib.context import CryptContext
import math
import pyotp
import qrcode
import io
import base64
import secrets
import string

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# JWT Configuration
SECRET_KEY = "your-secret-key-here"  # In production, use a secure random key
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="DSPT RBAC Application with MFA")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class DSPTRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str
    organisation_name: str
    status: str
    date_of_publication: str
    primary_sector: str
    integrated_care_board: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class DSPTRecordCreate(BaseModel):
    code: str
    organisation_name: str
    status: str
    date_of_publication: str
    primary_sector: str
    integrated_care_board: str

class DSPTRecordUpdate(BaseModel):
    code: Optional[str] = None
    organisation_name: Optional[str] = None
    status: Optional[str] = None
    date_of_publication: Optional[str] = None
    primary_sector: Optional[str] = None
    integrated_care_board: Optional[str] = None

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    role: str  # admin, editor, viewer
    full_name: str
    mfa_enabled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserLogin(BaseModel):
    username: str
    password: str

class MFAVerification(BaseModel):
    username: str
    password: str
    mfa_token: str

class MFASetupVerification(BaseModel):
    mfa_token: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User
    requires_mfa: Optional[bool] = False

class MFASetupResponse(BaseModel):
    secret: str
    qr_code: str
    backup_codes: List[str]

class DSPTSearchParams(BaseModel):
    page: int = 1
    limit: int = 20
    search: Optional[str] = None
    status_filter: Optional[str] = None
    sector_filter: Optional[str] = None

class DSPTSearchResponse(BaseModel):
    records: List[DSPTRecord]
    total: int
    page: int
    limit: int
    total_pages: int

# MFA Helper Functions
def generate_backup_codes(count: int = 10) -> List[str]:
    """Generate backup codes for MFA recovery"""
    backup_codes = []
    for _ in range(count):
        code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
        backup_codes.append(f"{code[:4]}-{code[4:]}")
    return backup_codes

def verify_totp_token(secret: str, token: str) -> bool:
    """Verify TOTP token with tolerance window"""
    totp = pyotp.TOTP(secret)
    # Allow for time drift - check current and previous/next time windows
    return totp.verify(token, valid_window=1)

def verify_backup_code(user_backup_codes: List[str], provided_code: str) -> bool:
    """Verify and consume backup code"""
    return provided_code in user_backup_codes

async def update_user_backup_codes(username: str, used_code: str):
    """Remove used backup code from user's codes"""
    user = await db.users.find_one({"username": username})
    if user and "backup_codes" in user:
        backup_codes = user["backup_codes"]
        if used_code in backup_codes:
            backup_codes.remove(used_code)
            await db.users.update_one(
                {"username": username},
                {"$set": {"backup_codes": backup_codes}}
            )

# Authentication and RBAC functions
def verify_password(plain_password, hashed_password):
    # For demo purposes, using plain text comparison
    # In production, use proper password hashing
    return plain_password == hashed_password

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def create_temp_mfa_token(username: str) -> str:
    """Create temporary token for MFA verification step"""
    data = {"sub": username, "mfa_pending": True, "exp": datetime.utcnow() + timedelta(minutes=5)}
    return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        
        # Check if this is a temporary MFA token
        if payload.get("mfa_pending"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="MFA verification required"
            )
            
    except jwt.PyJWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"username": username})
    if user is None:
        raise credentials_exception
    return User(**user)

def require_role(allowed_roles: List[str]):
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    return role_checker

# Authentication Routes
@api_router.post("/auth/login", response_model=Token)
async def login(user_credentials: UserLogin):
    user = await db.users.find_one({"username": user_credentials.username})
    if not user or not verify_password(user_credentials.password, user.get("password")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_obj = User(**user)
    
    # Check if MFA is enabled for this user
    if user.get("mfa_enabled", False) and user.get("mfa_secret"):
        # Return temporary token requiring MFA verification
        temp_token = create_temp_mfa_token(user["username"])
        return Token(
            access_token=temp_token, 
            token_type="bearer", 
            user=user_obj,
            requires_mfa=True
        )
    
    # Regular login without MFA
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.post("/auth/verify-mfa", response_model=Token)
async def verify_mfa(mfa_verification: MFAVerification):
    """Verify MFA token and complete login"""
    user = await db.users.find_one({"username": mfa_verification.username})
    if not user or not verify_password(mfa_verification.password, user.get("password")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    if not user.get("mfa_enabled", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA not enabled for this user"
        )
    
    # Verify TOTP token
    mfa_secret = user.get("mfa_secret")
    backup_codes = user.get("backup_codes", [])
    
    token_valid = False
    used_backup_code = None
    
    if mfa_secret and verify_totp_token(mfa_secret, mfa_verification.mfa_token):
        token_valid = True
    elif verify_backup_code(backup_codes, mfa_verification.mfa_token):
        token_valid = True
        used_backup_code = mfa_verification.mfa_token
    
    if not token_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid MFA token"
        )
    
    # Remove used backup code
    if used_backup_code:
        await update_user_backup_codes(mfa_verification.username, used_backup_code)
    
    # Create full access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    user_obj = User(**user)
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# MFA Management Routes
@api_router.post("/auth/mfa/setup", response_model=MFASetupResponse)
async def setup_mfa(current_user: User = Depends(get_current_user)):
    """Generate MFA secret and QR code for setup"""
    # Generate new TOTP secret
    secret = pyotp.random_base32()
    
    # Create TOTP object
    totp = pyotp.TOTP(secret)
    
    # Generate provisioning URI for QR code
    provisioning_uri = totp.provisioning_uri(
        name=current_user.username,
        issuer_name="DSPT Manager"
    )
    
    # Generate QR code
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(provisioning_uri)
    qr.make(fit=True)
    
    # Create QR code image
    qr_img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64 string
    buffer = io.BytesIO()
    qr_img.save(buffer, format='PNG')
    qr_code_b64 = base64.b64encode(buffer.getvalue()).decode()
    
    # Generate backup codes
    backup_codes = generate_backup_codes()
    
    # Store temporary secret (not activated until verified)
    await db.users.update_one(
        {"username": current_user.username},
        {"$set": {
            "mfa_secret_temp": secret,
            "backup_codes_temp": backup_codes
        }}
    )
    
    return MFASetupResponse(
        secret=secret,
        qr_code=f"data:image/png;base64,{qr_code_b64}",
        backup_codes=backup_codes
    )

@api_router.post("/auth/mfa/verify-setup")
async def verify_mfa_setup(
    verification: MFASetupVerification,
    current_user: User = Depends(get_current_user)
):
    """Verify MFA setup and enable MFA for user"""
    user = await db.users.find_one({"username": current_user.username})
    
    temp_secret = user.get("mfa_secret_temp")
    if not temp_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No MFA setup in progress"
        )
    
    # Verify the provided token
    if not verify_totp_token(temp_secret, verification.mfa_token):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid MFA token"
        )
    
    # Activate MFA
    backup_codes = user.get("backup_codes_temp", [])
    await db.users.update_one(
        {"username": current_user.username},
        {
            "$set": {
                "mfa_enabled": True,
                "mfa_secret": temp_secret,
                "backup_codes": backup_codes
            },
            "$unset": {
                "mfa_secret_temp": "",
                "backup_codes_temp": ""
            }
        }
    )
    
    return {"message": "MFA enabled successfully"}

@api_router.post("/auth/mfa/disable")
async def disable_mfa(current_user: User = Depends(get_current_user)):
    """Disable MFA for current user"""
    await db.users.update_one(
        {"username": current_user.username},
        {
            "$set": {"mfa_enabled": False},
            "$unset": {
                "mfa_secret": "",
                "backup_codes": ""
            }
        }
    )
    
    return {"message": "MFA disabled successfully"}

@api_router.get("/auth/mfa/backup-codes")
async def get_backup_codes(current_user: User = Depends(get_current_user)):
    """Get remaining backup codes for user"""
    user = await db.users.find_one({"username": current_user.username})
    
    if not user.get("mfa_enabled", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA not enabled"
        )
    
    backup_codes = user.get("backup_codes", [])
    return {"backup_codes": backup_codes}

@api_router.post("/auth/mfa/regenerate-backup-codes")
async def regenerate_backup_codes(current_user: User = Depends(get_current_user)):
    """Generate new backup codes"""
    user = await db.users.find_one({"username": current_user.username})
    
    if not user.get("mfa_enabled", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA not enabled"
        )
    
    new_backup_codes = generate_backup_codes()
    
    await db.users.update_one(
        {"username": current_user.username},
        {"$set": {"backup_codes": new_backup_codes}}
    )
    
    return {"backup_codes": new_backup_codes}

# DSPT Records Routes (unchanged)
@api_router.post("/dspt/search", response_model=DSPTSearchResponse)
async def search_dspt_records(
    params: DSPTSearchParams,
    current_user: User = Depends(get_current_user)
):
    # Build query
    query = {}
    if params.search:
        query["$or"] = [
            {"organisation_name": {"$regex": params.search, "$options": "i"}},
            {"code": {"$regex": params.search, "$options": "i"}},
            {"integrated_care_board": {"$regex": params.search, "$options": "i"}}
        ]
    
    if params.status_filter:
        query["status"] = {"$regex": params.status_filter, "$options": "i"}
    
    if params.sector_filter:
        query["primary_sector"] = {"$regex": params.sector_filter, "$options": "i"}
    
    # Get total count
    total = await db.dspt_records.count_documents(query)
    
    # Calculate pagination
    skip = (params.page - 1) * params.limit
    total_pages = math.ceil(total / params.limit)
    
    # Get records
    cursor = db.dspt_records.find(query).skip(skip).limit(params.limit)
    records = await cursor.to_list(length=params.limit)
    
    dspt_records = [DSPTRecord(**record) for record in records]
    
    return DSPTSearchResponse(
        records=dspt_records,
        total=total,
        page=params.page,
        limit=params.limit,
        total_pages=total_pages
    )

@api_router.get("/dspt/{record_id}", response_model=DSPTRecord)
async def get_dspt_record(
    record_id: str,
    current_user: User = Depends(get_current_user)
):
    record = await db.dspt_records.find_one({"id": record_id})
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return DSPTRecord(**record)

@api_router.post("/dspt", response_model=DSPTRecord)
async def create_dspt_record(
    record_data: DSPTRecordCreate,
    current_user: User = Depends(require_role(["admin", "editor"]))
):
    record_dict = record_data.dict()
    record_obj = DSPTRecord(**record_dict)
    await db.dspt_records.insert_one(record_obj.dict())
    return record_obj

@api_router.put("/dspt/{record_id}", response_model=DSPTRecord)
async def update_dspt_record(
    record_id: str,
    record_data: DSPTRecordUpdate,
    current_user: User = Depends(require_role(["admin", "editor"]))
):
    # Check if record exists
    existing_record = await db.dspt_records.find_one({"id": record_id})
    if not existing_record:
        raise HTTPException(status_code=404, detail="Record not found")
    
    # Prepare update data
    update_data = {}
    for field, value in record_data.dict().items():
        if value is not None:
            update_data[field] = value
    
    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.dspt_records.update_one(
            {"id": record_id},
            {"$set": update_data}
        )
    
    # Return updated record
    updated_record = await db.dspt_records.find_one({"id": record_id})
    return DSPTRecord(**updated_record)

@api_router.delete("/dspt/{record_id}")
async def delete_dspt_record(
    record_id: str,
    current_user: User = Depends(require_role(["admin"]))
):
    result = await db.dspt_records.delete_one({"id": record_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"message": "Record deleted successfully"}

# Dashboard Statistics
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    total_records = await db.dspt_records.count_documents({})
    
    # Status breakdown
    status_pipeline = [
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    status_breakdown = []
    async for doc in db.dspt_records.aggregate(status_pipeline):
        status_breakdown.append({"status": doc["_id"], "count": doc["count"]})
    
    # Sector breakdown
    sector_pipeline = [
        {"$group": {"_id": "$primary_sector", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    sector_breakdown = []
    async for doc in db.dspt_records.aggregate(sector_pipeline):
        sector_breakdown.append({"sector": doc["_id"], "count": doc["count"]})
    
    return {
        "total_records": total_records,
        "status_breakdown": status_breakdown,
        "sector_breakdown": sector_breakdown
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()