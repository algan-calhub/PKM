from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Header, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any, Union
import uuid
from datetime import datetime, timezone, timedelta, timedelta
import jwt
from passlib.context import CryptContext
import secrets
import hmac
import hashlib
import aiofiles
import shutil

ROOT_DIR = Path(__file__).parent
UPLOAD_DIR = ROOT_DIR.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
(UPLOAD_DIR / "images").mkdir(exist_ok=True)
(UPLOAD_DIR / "videos").mkdir(exist_ok=True)
(UPLOAD_DIR / "files").mkdir(exist_ok=True)

load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Auth Models
class UserRegister(BaseModel):
    username: str
    password: str
    email: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserSettings(BaseModel):
    font_size: str = "medium"  # small, medium, large
    accent_color: str = "#3B82F6"  # default blue
    dark_mode: bool = False

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

# API Key Model
class ApiKey(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    key: str  # The actual API key (hashed in DB)
    permissions: List[str] = Field(default_factory=lambda: ["read", "write"])  # read, write, delete
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    expires_at: Optional[str] = None
    last_used_at: Optional[str] = None

class ApiKeyCreate(BaseModel):
    name: str
    permissions: List[str] = ["read", "write"]
    expires_in_days: Optional[int] = None  # None = never expires

class ApiKeyResponse(BaseModel):
    id: str
    name: str
    key: str  # Only returned on creation
    permissions: List[str]
    created_at: str
    expires_at: Optional[str]

# Webhook Model
class Webhook(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    url: str
    events: List[str]  # page.created, page.updated, page.deleted
    secret: str  # For verifying webhook signatures
    active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    last_triggered_at: Optional[str] = None

class WebhookCreate(BaseModel):
    url: str
    events: List[str]

# Block Models - Database is now a block type
class DatabaseConfig(BaseModel):
    properties: List[Dict[str, Any]] = Field(default_factory=list)
    views: List[Dict[str, Any]] = Field(default_factory=list)
    page_ids: List[str] = Field(default_factory=list)  # Pages in this database

class Block(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # text, heading1, heading2, heading3, todo, bullet, number, toggle, quote, divider, callout, code, database
    content: Dict[str, Any] = Field(default_factory=dict)
    children: List[str] = Field(default_factory=list)  # Child block IDs
    database_config: Optional[DatabaseConfig] = None  # For database blocks
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Page Models
class Folder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str = "Neuer Ordner"
    parent_id: Optional[str] = None  # Parent folder ID or None for root
    project_id: Optional[str] = None  # Project ID if this folder is in a project
    user_id: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    # Soft delete fields
    is_deleted: bool = False
    deleted_at: Optional[str] = None
    expires_at: Optional[str] = None  # Auto-delete after 30 days

class FolderCreate(BaseModel):
    name: str = "Neuer Ordner"
    parent_id: Optional[str] = None
    project_id: Optional[str] = None

class FolderUpdate(BaseModel):
    name: Optional[str] = None
    parent_id: Optional[str] = None
    project_id: Optional[str] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str = "Neues Projekt"
    description: Optional[str] = None
    icon: Optional[str] = "📁"
    user_id: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    # Soft delete fields
    is_deleted: bool = False
    deleted_at: Optional[str] = None
    expires_at: Optional[str] = None  # Auto-delete after 30 days

class PageVersion(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    page_id: str
    version_number: int
    title: str
    content_snapshot: Dict[str, Any] = Field(default_factory=dict)  # Snapshot of blocks and content
    user_id: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Page(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = ""
    icon: Optional[str] = None
    cover: Optional[str] = None
    parent_id: Optional[str] = None  # Parent page ID or None for root
    folder_id: Optional[str] = None  # Folder ID if this page is in a folder
    project_id: Optional[str] = None  # Project ID if this page is in a project
    blocks: List[str] = Field(default_factory=list)  # Block IDs
    properties: Dict[str, Any] = Field(default_factory=dict)  # For database pages
    in_database: Optional[str] = None  # Database block ID if this page is in a database
    version_count: int = 0  # Number of versions saved
    user_id: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    # Soft delete fields
    is_deleted: bool = False
    deleted_at: Optional[str] = None
    expires_at: Optional[str] = None  # Auto-delete after 30 days

class PageCreate(BaseModel):
    title: str = ""
    icon: Optional[str] = None
    cover: Optional[str] = None
    parent_id: Optional[str] = None
    folder_id: Optional[str] = None
    project_id: Optional[str] = None
    in_database: Optional[str] = None

class PageUpdate(BaseModel):
    title: Optional[str] = None
    icon: Optional[str] = None
    cover: Optional[str] = None
    folder_id: Optional[str] = None
    project_id: Optional[str] = None
    properties: Optional[Dict[str, Any]] = None

class TrashItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    item_id: str  # Original item ID
    item_type: str  # 'page', 'folder', 'project'
    item_name: str  # Name for display
    item_data: Dict[str, Any]  # Full item data for restoration
    user_id: str
    deleted_at: str
    expires_at: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class BlockCreate(BaseModel):
    type: str
    content: Dict[str, Any] = Field(default_factory=dict)
    page_id: str
    parent_block_id: Optional[str] = None
    database_config: Optional[DatabaseConfig] = None

class BlockUpdate(BaseModel):
    content: Optional[Dict[str, Any]] = None
    type: Optional[str] = None
    database_config: Optional[DatabaseConfig] = None

# Helper Functions
# Utility functions for soft delete
def get_expires_at(days=30):
    """Calculate expiration date (default 30 days from now)"""
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()

async def soft_delete_item(collection, item_id, item_type, user_id):
    """Move item to trash and mark as deleted"""
    # Get the original item (exclude _id to avoid ObjectId serialization issues)
    item = await collection.find_one({"id": item_id, "user_id": user_id}, {"_id": 0})
    if not item:
        return False
    
    # Create trash entry
    deleted_at = datetime.now(timezone.utc).isoformat()
    expires_at = get_expires_at(30)
    
    trash_item = TrashItem(
        item_id=item_id,
        item_type=item_type,
        item_name=item.get('name', item.get('title', 'Unnamed')),
        item_data=item,
        user_id=user_id,
        deleted_at=deleted_at,
        expires_at=expires_at
    )
    
    # Insert into trash collection
    await db.trash.insert_one(trash_item.model_dump())
    
    # Mark original as deleted
    await collection.update_one(
        {"id": item_id},
        {"$set": {
            "is_deleted": True,
            "deleted_at": deleted_at,
            "expires_at": expires_at,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return True
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# API Key Authentication
async def get_user_from_api_key(x_api_key: str = Header(...)):
    # Hash the provided key
    key_hash = pwd_context.hash(x_api_key)
    
    # Find API key in database
    api_key = await db.api_keys.find_one({"key": x_api_key})
    if not api_key:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    # Check if expired
    if api_key.get("expires_at"):
        expires_at = datetime.fromisoformat(api_key["expires_at"])
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="API key has expired")
    
    # Update last_used_at
    await db.api_keys.update_one(
        {"id": api_key["id"]},
        {"$set": {"last_used_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Get user
    user = await db.users.find_one({"id": api_key["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return {"user": User(**user), "permissions": api_key.get("permissions", ["read"])}

# Auth Routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        username=user_data.username,
        email=user_data.email
    )
    
    user_doc = user.model_dump()
    user_doc["hashed_password"] = hashed_password
    
    await db.users.insert_one(user_doc)
    
    # Create token
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(access_token=access_token, user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user or not verify_password(user_data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    user_obj = User(**user)
    access_token = create_access_token(data={"sub": user_obj.id})
    
    return Token(access_token=access_token, user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# User Profile Management
class UserProfileUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

@api_router.put("/users/me", response_model=User)
async def update_profile(profile_data: UserProfileUpdate, current_user: User = Depends(get_current_user)):
    update_data = {}
    
    if profile_data.username:
        # Check if username already exists
        existing = await db.users.find_one({"username": profile_data.username, "id": {"$ne": current_user.id}})
        if existing:
            raise HTTPException(status_code=400, detail="Username bereits vergeben")
        update_data["username"] = profile_data.username
    
    if profile_data.email is not None:
        update_data["email"] = profile_data.email
    
    if update_data:
        await db.users.update_one(
            {"id": current_user.id},
            {"$set": update_data}
        )
    
    # Fetch updated user
    user = await db.users.find_one({"id": current_user.id})
    return User(**user)

@api_router.put("/users/me/password")
async def change_password(password_data: PasswordChange, current_user: User = Depends(get_current_user)):
    # Verify current password
    user = await db.users.find_one({"id": current_user.id})
    if not verify_password(password_data.current_password, user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Aktuelles Passwort ist falsch")
    
    # Hash new password
    hashed_password = get_password_hash(password_data.new_password)
    
    # Update password
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"hashed_password": hashed_password}}
    )
    
    return {"success": True, "message": "Passwort erfolgreich geändert"}

@api_router.get("/users/me/settings", response_model=UserSettings)
async def get_user_settings(current_user: User = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user.id})
    
    # Return settings or defaults
    settings = user.get("settings", {})
    return UserSettings(
        font_size=settings.get("font_size", "medium"),
        accent_color=settings.get("accent_color", "#3B82F6"),
        dark_mode=settings.get("dark_mode", False)
    )

@api_router.put("/users/me/settings", response_model=UserSettings)
async def update_user_settings(settings: UserSettings, current_user: User = Depends(get_current_user)):
    # Update settings in user document
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"settings": settings.model_dump()}}
    )
    
    return settings

# API Key Management Routes
@api_router.post("/api-keys", response_model=ApiKeyResponse)
async def create_api_key(key_data: ApiKeyCreate, current_user: User = Depends(get_current_user)):
    # Generate a secure random API key
    api_key_value = f"pk_{secrets.token_urlsafe(32)}"
    
    # Calculate expiration
    expires_at = None
    if key_data.expires_in_days:
        expires_at = (datetime.now(timezone.utc) + timedelta(days=key_data.expires_in_days)).isoformat()
    
    # Create API key
    api_key = ApiKey(
        user_id=current_user.id,
        name=key_data.name,
        key=api_key_value,  # Store plain key (in production, consider hashing)
        permissions=key_data.permissions,
        expires_at=expires_at
    )
    
    await db.api_keys.insert_one(api_key.model_dump())
    
    return ApiKeyResponse(
        id=api_key.id,
        name=api_key.name,
        key=api_key_value,  # Only returned on creation
        permissions=api_key.permissions,
        created_at=api_key.created_at,
        expires_at=api_key.expires_at
    )

@api_router.get("/api-keys")
async def list_api_keys(current_user: User = Depends(get_current_user)):
    keys = await db.api_keys.find({"user_id": current_user.id}, {"_id": 0}).to_list(length=None)
    # Don't return the actual key value for security
    for key in keys:
        key["key"] = f"{key['key'][:8]}..." if key.get("key") else "***"
    return keys

@api_router.delete("/api-keys/{key_id}")
async def revoke_api_key(key_id: str, current_user: User = Depends(get_current_user)):
    result = await db.api_keys.delete_one({"id": key_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="API key not found")
    return {"success": True, "message": "API key revoked"}

# Webhook Management Routes
@api_router.post("/webhooks", response_model=Webhook)
async def create_webhook(webhook_data: WebhookCreate, current_user: User = Depends(get_current_user)):
    # Generate a secret for webhook signature verification
    secret = secrets.token_urlsafe(32)
    
    webhook = Webhook(
        user_id=current_user.id,
        url=webhook_data.url,
        events=webhook_data.events,
        secret=secret
    )
    
    await db.webhooks.insert_one(webhook.model_dump())
    return webhook

@api_router.get("/webhooks")
async def list_webhooks(current_user: User = Depends(get_current_user)):
    webhooks = await db.webhooks.find({"user_id": current_user.id}, {"_id": 0}).to_list(length=None)
    return webhooks

@api_router.delete("/webhooks/{webhook_id}")
async def delete_webhook(webhook_id: str, current_user: User = Depends(get_current_user)):
    result = await db.webhooks.delete_one({"id": webhook_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return {"success": True, "message": "Webhook deleted"}

@api_router.post("/webhooks/{webhook_id}/test")
async def test_webhook(webhook_id: str, current_user: User = Depends(get_current_user)):
    webhook = await db.webhooks.find_one({"id": webhook_id, "user_id": current_user.id})
    if not webhook:
        raise HTTPException(status_code=404, detail="Webhook not found")
    
    # Send test payload
    import httpx
    test_payload = {
        "event": "test",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "data": {"message": "This is a test webhook"}
    }
    
    # Create signature
    signature = hmac.new(
        webhook["secret"].encode(),
        str(test_payload).encode(),
        hashlib.sha256
    ).hexdigest()
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                webhook["url"],
                json=test_payload,
                headers={"X-Webhook-Signature": signature},
                timeout=10.0
            )
            return {
                "success": True,
                "status_code": response.status_code,
                "response": response.text[:200]
            }
    except Exception as e:
        return {"success": False, "error": str(e)}

# Webhook trigger helper function
async def trigger_webhooks(user_id: str, event: str, data: dict):
    webhooks = await db.webhooks.find({
        "user_id": user_id,
        "active": True,
        "events": event
    }).to_list(length=None)
    
    import httpx
    for webhook in webhooks:
        payload = {
            "event": event,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": data
        }
        
        # Create signature
        signature = hmac.new(
            webhook["secret"].encode(),
            str(payload).encode(),
            hashlib.sha256
        ).hexdigest()
        
        try:
            async with httpx.AsyncClient() as client:
                await client.post(
                    webhook["url"],
                    json=payload,
                    headers={"X-Webhook-Signature": signature},
                    timeout=5.0
                )
                # Update last_triggered_at
                await db.webhooks.update_one(
                    {"id": webhook["id"]},
                    {"$set": {"last_triggered_at": datetime.now(timezone.utc).isoformat()}}
                )
        except Exception as e:
            print(f"Webhook trigger failed: {e}")

# File Upload Routes
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
ALLOWED_VIDEO_TYPES = {"video/mp4", "video/webm", "video/ogg", "video/quicktime"}
ALLOWED_FILE_TYPES = {"application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 
                      "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                      "text/plain", "text/csv"}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB

@api_router.post("/upload/image")
async def upload_image(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Ungültiges Bildformat. Erlaubt: JPEG, PNG, GIF, WebP")
    
    # Check file size
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"Datei zu groß. Maximum: {MAX_FILE_SIZE // (1024*1024)}MB")
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1]
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = UPLOAD_DIR / "images" / unique_filename
    
    # Save file
    async with aiofiles.open(file_path, 'wb') as f:
        await f.write(contents)
    
    # Return URL
    file_url = f"/uploads/images/{unique_filename}"
    return {"url": file_url, "filename": file.filename}

@api_router.post("/upload/video")
async def upload_video(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    if file.content_type not in ALLOWED_VIDEO_TYPES:
        raise HTTPException(status_code=400, detail="Ungültiges Videoformat. Erlaubt: MP4, WebM, OGG")
    
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"Datei zu groß. Maximum: {MAX_FILE_SIZE // (1024*1024)}MB")
    
    file_extension = file.filename.split('.')[-1]
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = UPLOAD_DIR / "videos" / unique_filename
    
    async with aiofiles.open(file_path, 'wb') as f:
        await f.write(contents)
    
    file_url = f"/uploads/videos/{unique_filename}"
    return {"url": file_url, "filename": file.filename}

@api_router.post("/upload/file")
async def upload_file(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    # Allow more file types for general files
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"Datei zu groß. Maximum: {MAX_FILE_SIZE // (1024*1024)}MB")
    
    file_extension = file.filename.split('.')[-1] if '.' in file.filename else 'bin'
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = UPLOAD_DIR / "files" / unique_filename
    
    async with aiofiles.open(file_path, 'wb') as f:
        await f.write(contents)
    
    file_url = f"/uploads/files/{unique_filename}"
    return {"url": file_url, "filename": file.filename, "size": len(contents)}

# Page Routes
@api_router.post("/pages", response_model=Page)
async def create_page(page_data: PageCreate, current_user: User = Depends(get_current_user)):
    page = Page(
        **page_data.model_dump(),
        user_id=current_user.id
    )
    
    # Create initial empty text block
    initial_block = Block(type="text", content={"text": ""})
    await db.blocks.insert_one(initial_block.model_dump())
    page.blocks = [initial_block.id]
    
    doc = page.model_dump()
    await db.pages.insert_one(doc)
    
    return page

@api_router.get("/pages", response_model=List[Page])
async def get_pages(parent_id: Optional[str] = None, in_database: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"user_id": current_user.id, "is_deleted": {"$ne": True}}
    
    if in_database:
        query["in_database"] = in_database
    elif parent_id:
        query["parent_id"] = parent_id
    else:
        # Root pages (not in any database or parent)
        query["parent_id"] = None
        query["in_database"] = None
    
    pages = await db.pages.find(query, {"_id": 0}).to_list(1000)
    return pages

@api_router.get("/pages/{page_id}", response_model=Page)
async def get_page(page_id: str, current_user: User = Depends(get_current_user)):
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    return page

@api_router.patch("/pages/{page_id}", response_model=Page)
async def update_page(page_id: str, page_data: PageUpdate, current_user: User = Depends(get_current_user)):
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    update_data = {k: v for k, v in page_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.pages.update_one({"id": page_id}, {"$set": update_data})
    
    updated_page = await db.pages.find_one({"id": page_id}, {"_id": 0})
    return updated_page

@api_router.delete("/pages/{page_id}")
async def delete_page(page_id: str, current_user: User = Depends(get_current_user)):
    # Use soft delete instead of hard delete
    success = await soft_delete_item(db.pages, page_id, "page", current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Page not found")
    
    return {"success": True}

# Export/Import Routes
from fastapi.responses import PlainTextResponse

@api_router.get("/pages/{page_id}/export")
async def export_page(page_id: str, format: str = "md", current_user: User = Depends(get_current_user)):
    # Get page
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    # Get all blocks
    blocks = await db.blocks.find({"id": {"$in": page.get("blocks", [])}}).to_list(length=None)
    blocks_dict = {block["id"]: block for block in blocks}
    
    if format == "md":
        # Convert to Markdown
        markdown = f"# {page.get('title', 'Untitled')}\n\n"
        
        for block_id in page.get("blocks", []):
            block = blocks_dict.get(block_id)
            if not block:
                continue
                
            block_type = block.get("type")
            content = block.get("content", {})
            
            if block_type == "text":
                markdown += content.get("text", "") + "\n\n"
            elif block_type == "heading1":
                markdown += f"# {content.get('text', '')}\n\n"
            elif block_type == "heading2":
                markdown += f"## {content.get('text', '')}\n\n"
            elif block_type == "heading3":
                markdown += f"### {content.get('text', '')}\n\n"
            elif block_type == "bullet":
                markdown += f"- {content.get('text', '')}\n"
            elif block_type == "number":
                markdown += f"1. {content.get('text', '')}\n"
            elif block_type == "todo":
                checked = "x" if content.get("checked") else " "
                markdown += f"- [{checked}] {content.get('text', '')}\n"
            elif block_type == "quote":
                markdown += f"> {content.get('text', '')}\n\n"
            elif block_type == "code":
                lang = content.get("language", "")
                code = content.get("code", "")
                markdown += f"```{lang}\n{code}\n```\n\n"
            elif block_type == "divider":
                markdown += "---\n\n"
        
        return PlainTextResponse(
            content=markdown,
            media_type="text/markdown",
            headers={
                "Content-Disposition": f"attachment; filename={page.get('title', 'page')}.md"
            }
        )
    else:
        raise HTTPException(status_code=400, detail="Unsupported format")

class ImportData(BaseModel):
    content: str
    title: Optional[str] = None
    folder_id: Optional[str] = None
    project_id: Optional[str] = None

@api_router.post("/pages/import")
async def import_page(import_data: ImportData, current_user: User = Depends(get_current_user)):
    # Parse markdown content
    lines = import_data.content.split('\n')
    
    # Extract title from first heading or use provided title
    title = import_data.title or "Importierte Seite"
    blocks_to_create = []
    
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        
        if not line:
            i += 1
            continue
        
        # Parse different markdown elements
        if line.startswith('# '):
            if i == 0 and not import_data.title:
                title = line[2:]
            else:
                blocks_to_create.append({"type": "heading1", "content": {"text": line[2:]}})
        elif line.startswith('## '):
            blocks_to_create.append({"type": "heading2", "content": {"text": line[3:]}})
        elif line.startswith('### '):
            blocks_to_create.append({"type": "heading3", "content": {"text": line[4:]}})
        elif line.startswith('- [x] ') or line.startswith('- [ ] '):
            checked = line[3] == 'x'
            blocks_to_create.append({"type": "todo", "content": {"text": line[6:], "checked": checked}})
        elif line.startswith('- '):
            blocks_to_create.append({"type": "bullet", "content": {"text": line[2:]}})
        elif line.startswith('1. '):
            blocks_to_create.append({"type": "number", "content": {"text": line[3:]}})
        elif line.startswith('> '):
            blocks_to_create.append({"type": "quote", "content": {"text": line[2:]}})
        elif line.startswith('```'):
            # Code block
            lang = line[3:].strip()
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith('```'):
                code_lines.append(lines[i])
                i += 1
            blocks_to_create.append({"type": "code", "content": {"language": lang, "code": '\n'.join(code_lines)}})
        elif line == '---':
            blocks_to_create.append({"type": "divider", "content": {}})
        else:
            # Regular text
            blocks_to_create.append({"type": "text", "content": {"text": line}})
        
        i += 1
    
    # Create page
    page = Page(
        title=title,
        user_id=current_user.id,
        folder_id=import_data.folder_id,
        project_id=import_data.project_id
    )
    
    # Create blocks
    block_ids = []
    for block_data in blocks_to_create:
        block = Block(**block_data)
        await db.blocks.insert_one(block.model_dump())
        block_ids.append(block.id)
    
    page.blocks = block_ids
    await db.pages.insert_one(page.model_dump())
    
    return page

# Block Routes
@api_router.post("/blocks", response_model=Block)
async def create_block(block_data: BlockCreate, current_user: User = Depends(get_current_user)):
    # Verify page belongs to user
    page = await db.pages.find_one({"id": block_data.page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    block = Block(
        type=block_data.type,
        content=block_data.content,
        database_config=block_data.database_config
    )
    
    doc = block.model_dump()
    await db.blocks.insert_one(doc)
    
    # Add block to page
    await db.pages.update_one(
        {"id": block_data.page_id},
        {"$push": {"blocks": block.id}, "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return block

@api_router.get("/blocks/{block_id}", response_model=Block)
async def get_block(block_id: str, current_user: User = Depends(get_current_user)):
    block = await db.blocks.find_one({"id": block_id}, {"_id": 0})
    if not block:
        raise HTTPException(status_code=404, detail="Block not found")
    return block

@api_router.patch("/blocks/{block_id}", response_model=Block)
async def update_block(block_id: str, block_data: BlockUpdate, current_user: User = Depends(get_current_user)):
    block = await db.blocks.find_one({"id": block_id})
    if not block:
        raise HTTPException(status_code=404, detail="Block not found")
    
    update_data = {k: v for k, v in block_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.blocks.update_one({"id": block_id}, {"$set": update_data})
    
    updated_block = await db.blocks.find_one({"id": block_id}, {"_id": 0})
    return updated_block

@api_router.delete("/blocks/{block_id}")
async def delete_block(block_id: str, current_user: User = Depends(get_current_user)):
    block = await db.blocks.find_one({"id": block_id})
    if not block:
        raise HTTPException(status_code=404, detail="Block not found")
    
    # Remove block from any page
    await db.pages.update_many(
        {},
        {"$pull": {"blocks": block_id}}
    )
    
    # Delete the block
    await db.blocks.delete_one({"id": block_id})
    
    return {"success": True}

@api_router.get("/pages/{page_id}/blocks", response_model=List[Block])
async def get_page_blocks(page_id: str, current_user: User = Depends(get_current_user)):
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    block_ids = page.get("blocks", [])
    if not block_ids:
        return []
    
    blocks = await db.blocks.find({"id": {"$in": block_ids}}, {"_id": 0}).to_list(1000)
    
    # Sort blocks by order in page
    block_map = {b["id"]: b for b in blocks}
    sorted_blocks = [block_map[bid] for bid in block_ids if bid in block_map]
    
    return sorted_blocks

# ==================== Folder Endpoints ====================

@api_router.post("/folders", response_model=Folder)
async def create_folder(
    folder_data: FolderCreate,
    current_user: User = Depends(get_current_user)
):
    folder = Folder(
        name=folder_data.name,
        parent_id=folder_data.parent_id,
        project_id=folder_data.project_id,
        user_id=current_user.id
    )
    await db.folders.insert_one(folder.model_dump())
    return folder

@api_router.get("/folders", response_model=List[Folder])
async def get_folders(current_user: User = Depends(get_current_user)):
    folders = await db.folders.find({"user_id": current_user.id, "is_deleted": {"$ne": True}}).to_list(length=None)
    return [Folder(**folder) for folder in folders]

@api_router.put("/folders/{folder_id}", response_model=Folder)
async def update_folder(
    folder_id: str,
    folder_data: FolderUpdate,
    current_user: User = Depends(get_current_user)
):
    folder = await db.folders.find_one({"id": folder_id, "user_id": current_user.id})
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if folder_data.name is not None:
        update_data["name"] = folder_data.name
    if folder_data.parent_id is not None:
        update_data["parent_id"] = folder_data.parent_id
    if folder_data.project_id is not None:
        update_data["project_id"] = folder_data.project_id
    
    await db.folders.update_one({"id": folder_id}, {"$set": update_data})
    updated_folder = await db.folders.find_one({"id": folder_id})
    return Folder(**updated_folder)

@api_router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str, current_user: User = Depends(get_current_user)):
    # Use soft delete instead of hard delete
    success = await soft_delete_item(db.folders, folder_id, "folder", current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Folder not found")
    
    # Cascade delete: Also delete all pages in this folder
    pages_in_folder = await db.pages.find(
        {"folder_id": folder_id, "user_id": current_user.id}
    ).to_list(length=None)
    
    # Soft delete all pages in this folder
    for page in pages_in_folder:
        await soft_delete_item(db.pages, page["id"], "page", current_user.id)
    
    return {"success": True}

# ==================== Project Endpoints ====================

@api_router.post("/projects", response_model=Project)
async def create_project(
    name: str = "Neues Projekt",
    description: Optional[str] = None,
    icon: Optional[str] = "📁",
    current_user: User = Depends(get_current_user)
):
    project = Project(
        name=name,
        description=description,
        icon=icon,
        user_id=current_user.id
    )
    await db.projects.insert_one(project.model_dump())
    return project

@api_router.get("/projects", response_model=List[Project])
async def get_projects(current_user: User = Depends(get_current_user)):
    projects = await db.projects.find({"user_id": current_user.id, "is_deleted": {"$ne": True}}).to_list(length=None)
    return [Project(**project) for project in projects]

@api_router.put("/projects/{project_id}", response_model=Project)
async def update_project(
    project_id: str,
    update_data: ProjectUpdate,
    current_user: User = Depends(get_current_user)
):
    project = await db.projects.find_one({"id": project_id, "user_id": current_user.id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    update_fields = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if update_data.name is not None:
        update_fields["name"] = update_data.name
    if update_data.description is not None:
        update_fields["description"] = update_data.description
    if update_data.icon is not None:
        update_fields["icon"] = update_data.icon
    
    await db.projects.update_one({"id": project_id}, {"$set": update_fields})
    updated_project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    return Project(**updated_project)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: User = Depends(get_current_user)):
    # Use soft delete instead of hard delete
    success = await soft_delete_item(db.projects, project_id, "project", current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Cascade delete: Also delete all folders and pages in this project
    # Get all folders in this project
    folders_in_project = await db.folders.find(
        {"project_id": project_id, "user_id": current_user.id}
    ).to_list(length=None)
    
    # Soft delete all folders in this project
    for folder in folders_in_project:
        await soft_delete_item(db.folders, folder["id"], "folder", current_user.id)
    
    # Get all pages in this project (including those in folders)
    pages_in_project = await db.pages.find(
        {"project_id": project_id, "user_id": current_user.id}
    ).to_list(length=None)
    
    # Soft delete all pages in this project
    for page in pages_in_project:
        await soft_delete_item(db.pages, page["id"], "page", current_user.id)
    
    return {"success": True}

# ==================== Version History Endpoints ====================

# ==================== Trash/Papierkorb Endpoints ====================

@api_router.get("/trash", response_model=List[TrashItem])
async def get_trash(current_user: User = Depends(get_current_user)):
    """Get all items in trash for current user"""
    trash_items = await db.trash.find({"user_id": current_user.id}, {"_id": 0}).to_list(length=None)
    return [TrashItem(**item) for item in trash_items]

@api_router.post("/trash/{trash_id}/restore")
async def restore_from_trash(trash_id: str, current_user: User = Depends(get_current_user)):
    """Restore an item from trash"""
    # Get trash item
    trash_item = await db.trash.find_one({"id": trash_id, "user_id": current_user.id})
    if not trash_item:
        raise HTTPException(status_code=404, detail="Trash item not found")
    
    # Get the appropriate collection
    item_type = trash_item["item_type"]
    if item_type == "page":
        collection = db.pages
    elif item_type == "folder":
        collection = db.folders
    elif item_type == "project":
        collection = db.projects
    else:
        raise HTTPException(status_code=400, detail="Invalid item type")
    
    # Restore the original item
    original_data = trash_item["item_data"]
    original_data["is_deleted"] = False
    original_data["deleted_at"] = None
    original_data["expires_at"] = None
    original_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Update in original collection
    await collection.update_one(
        {"id": original_data["id"]},
        {"$set": original_data}
    )
    
    # Remove from trash
    await db.trash.delete_one({"id": trash_id})
    
    return {"success": True, "message": f"{item_type.capitalize()} restored"}

@api_router.delete("/trash/{trash_id}")
async def permanently_delete(trash_id: str, current_user: User = Depends(get_current_user)):
    """Permanently delete an item from trash"""
    # Get trash item
    trash_item = await db.trash.find_one({"id": trash_id, "user_id": current_user.id})
    if not trash_item:
        raise HTTPException(status_code=404, detail="Trash item not found")
    
    # Remove from original collection
    item_type = trash_item["item_type"]
    item_id = trash_item["item_id"]
    
    if item_type == "page":
        # Also delete all blocks in the page
        page = await db.pages.find_one({"id": item_id})
        if page:
            await db.blocks.delete_many({"id": {"$in": page.get("blocks", [])}})
        await db.pages.delete_one({"id": item_id})
    elif item_type == "folder":
        await db.folders.delete_one({"id": item_id})
    elif item_type == "project":
        await db.projects.delete_one({"id": item_id})
    
    # Remove from trash
    await db.trash.delete_one({"id": trash_id})
    
    return {"success": True, "message": f"{item_type.capitalize()} permanently deleted"}

@api_router.delete("/trash/expired")
async def cleanup_expired_trash():
    """Clean up expired items from trash (called by scheduled task)"""
    current_time = datetime.now(timezone.utc).isoformat()
    
    # Find expired items
    expired_items = await db.trash.find({"expires_at": {"$lt": current_time}}).to_list(length=None)
    
    for item in expired_items:
        # Permanently delete from original collection
        item_type = item["item_type"]
        item_id = item["item_id"]
        
        if item_type == "page":
            # Also delete all blocks in the page
            page = await db.pages.find_one({"id": item_id})
            if page:
                await db.blocks.delete_many({"id": {"$in": page.get("blocks", [])}})
            await db.pages.delete_one({"id": item_id})
        elif item_type == "folder":
            await db.folders.delete_one({"id": item_id})
        elif item_type == "project":
            await db.projects.delete_one({"id": item_id})
    
    # Remove expired items from trash
    result = await db.trash.delete_many({"expires_at": {"$lt": current_time}})
    
    return {"success": True, "deleted_count": result.deleted_count}

# ==================== Version History Endpoints ====================

@api_router.post("/pages/{page_id}/versions")
async def create_version(
    page_id: str,
    current_user: User = Depends(get_current_user)
):
    """Create a snapshot/version of the current page state"""
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    # Get all blocks for this page
    blocks = await db.blocks.find({"id": {"$in": page.get("blocks", [])}}).to_list(length=None)
    
    # Create version snapshot
    version = PageVersion(
        page_id=page_id,
        version_number=page.get("version_count", 0) + 1,
        title=page.get("title", ""),
        content_snapshot={
            "blocks": blocks,
            "properties": page.get("properties", {})
        },
        user_id=current_user.id
    )
    
    await db.page_versions.insert_one(version.model_dump())
    
    # Update version count
    await db.pages.update_one(
        {"id": page_id},
        {"$inc": {"version_count": 1}}
    )
    
    return version

@api_router.get("/pages/{page_id}/versions", response_model=List[PageVersion])
async def get_page_versions(
    page_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get all versions of a page"""
    versions = await db.page_versions.find(
        {"page_id": page_id, "user_id": current_user.id}
    ).sort("version_number", -1).to_list(length=None)
    
    return [PageVersion(**v) for v in versions]

@api_router.post("/pages/{page_id}/restore/{version_id}")
async def restore_version(
    page_id: str,
    version_id: str,
    current_user: User = Depends(get_current_user)
):
    """Restore a page to a previous version"""
    # Get the version
    version = await db.page_versions.find_one({"id": version_id, "page_id": page_id, "user_id": current_user.id})
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    
    # Get current page
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    # Create a version of current state before restoring
    await create_version(page_id, current_user)
    
    # Delete old blocks
    await db.blocks.delete_many({"id": {"$in": page.get("blocks", [])}})
    
    # Restore blocks from snapshot
    snapshot = version.get("content_snapshot", {})
    restored_blocks = snapshot.get("blocks", [])
    block_ids = []
    
    for block_data in restored_blocks:
        block_data["id"] = str(uuid.uuid4())  # New IDs for restored blocks
        await db.blocks.insert_one(block_data)
        block_ids.append(block_data["id"])
    
    # Update page
    await db.pages.update_one(
        {"id": page_id},
        {"$set": {
            "title": version.get("title", ""),
            "blocks": block_ids,
            "properties": snapshot.get("properties", {}),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Version restored successfully", "version_number": version.get("version_number")}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for uploads
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
