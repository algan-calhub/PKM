from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any, Union
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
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

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

# Block Models
class Block(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # text, heading1, heading2, heading3, todo, bullet, number, toggle, quote, divider, callout, code
    content: Dict[str, Any] = Field(default_factory=dict)
    children: List[str] = Field(default_factory=list)  # Child block IDs
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Page Models
class Page(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = ""
    icon: Optional[str] = None
    cover: Optional[str] = None
    parent_id: Optional[str] = None  # Parent page ID or None for root
    blocks: List[str] = Field(default_factory=list)  # Block IDs
    properties: Dict[str, Any] = Field(default_factory=dict)  # For database pages
    is_database: bool = False
    database_id: Optional[str] = None  # If this page belongs to a database
    user_id: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PageCreate(BaseModel):
    title: str = ""
    icon: Optional[str] = None
    cover: Optional[str] = None
    parent_id: Optional[str] = None
    is_database: bool = False
    database_id: Optional[str] = None

class PageUpdate(BaseModel):
    title: Optional[str] = None
    icon: Optional[str] = None
    cover: Optional[str] = None
    properties: Optional[Dict[str, Any]] = None

# Database Models
class PropertyConfig(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # title, text, number, select, multi_select, date, checkbox, status, person, url, email, phone, relation, rollup, formula
    options: Optional[List[Dict[str, Any]]] = None  # For select/multi-select
    relation_database_id: Optional[str] = None
    rollup_property_id: Optional[str] = None
    rollup_function: Optional[str] = None  # sum, average, count, etc.
    formula: Optional[str] = None

class DatabaseView(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # table, board, timeline, calendar, list, gallery
    group_by: Optional[str] = None  # Property ID to group by
    sort_by: List[Dict[str, Any]] = Field(default_factory=list)
    filters: List[Dict[str, Any]] = Field(default_factory=list)
    visible_properties: List[str] = Field(default_factory=list)
    properties_config: Dict[str, Any] = Field(default_factory=dict)

class Database(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    icon: Optional[str] = None
    cover: Optional[str] = None
    properties: List[PropertyConfig] = Field(default_factory=list)
    views: List[DatabaseView] = Field(default_factory=list)
    page_ids: List[str] = Field(default_factory=list)  # Pages in this database
    user_id: str
    parent_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DatabaseCreate(BaseModel):
    title: str
    icon: Optional[str] = None
    cover: Optional[str] = None
    parent_id: Optional[str] = None
    properties: Optional[List[PropertyConfig]] = None

class DatabaseUpdate(BaseModel):
    title: Optional[str] = None
    icon: Optional[str] = None
    cover: Optional[str] = None
    properties: Optional[List[PropertyConfig]] = None
    views: Optional[List[DatabaseView]] = None

class BlockCreate(BaseModel):
    type: str
    content: Dict[str, Any] = Field(default_factory=dict)
    page_id: str
    parent_block_id: Optional[str] = None

class BlockUpdate(BaseModel):
    content: Optional[Dict[str, Any]] = None
    type: Optional[str] = None

# Helper Functions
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

# Page Routes
@api_router.post("/pages", response_model=Page)
async def create_page(page_data: PageCreate, current_user: User = Depends(get_current_user)):
    page = Page(
        **page_data.model_dump(),
        user_id=current_user.id
    )
    
    doc = page.model_dump()
    await db.pages.insert_one(doc)
    
    return page

@api_router.get("/pages", response_model=List[Page])
async def get_pages(parent_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"user_id": current_user.id}
    if parent_id:
        query["parent_id"] = parent_id
    else:
        query["parent_id"] = None
    
    pages = await db.pages.find(query, {"_id": 0}).to_list(1000)
    return pages

@api_router.get("/pages/{page_id}", response_model=Page)
async def get_page(page_id: str, current_user: User = Depends(get_current_user)):
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id}, {"_id": 0})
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
    page = await db.pages.find_one({"id": page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    # Delete all blocks in the page
    await db.blocks.delete_many({"id": {"$in": page.get("blocks", [])}})
    
    # Delete the page
    await db.pages.delete_one({"id": page_id})
    
    return {"success": True}

# Block Routes
@api_router.post("/blocks", response_model=Block)
async def create_block(block_data: BlockCreate, current_user: User = Depends(get_current_user)):
    # Verify page belongs to user
    page = await db.pages.find_one({"id": block_data.page_id, "user_id": current_user.id})
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    
    block = Block(
        type=block_data.type,
        content=block_data.content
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

# Database Routes
@api_router.post("/databases", response_model=Database)
async def create_database(db_data: DatabaseCreate, current_user: User = Depends(get_current_user)):
    # Create default properties if none provided
    default_properties = db_data.properties or [
        PropertyConfig(name="Name", type="title"),
        PropertyConfig(name="Status", type="status", options=[
            {"name": "Not Started", "color": "gray"},
            {"name": "In Progress", "color": "blue"},
            {"name": "Done", "color": "green"}
        ])
    ]
    
    # Create default views
    default_views = [
        DatabaseView(name="Table", type="table"),
        DatabaseView(name="Board", type="board", group_by="Status")
    ]
    
    database = Database(
        title=db_data.title,
        icon=db_data.icon,
        cover=db_data.cover,
        parent_id=db_data.parent_id,
        properties=default_properties,
        views=default_views,
        user_id=current_user.id
    )
    
    doc = database.model_dump()
    await db.databases.insert_one(doc)
    
    return database

@api_router.get("/databases", response_model=List[Database])
async def get_databases(current_user: User = Depends(get_current_user)):
    databases = await db.databases.find({"user_id": current_user.id}, {"_id": 0}).to_list(1000)
    return databases

@api_router.get("/databases/{database_id}", response_model=Database)
async def get_database(database_id: str, current_user: User = Depends(get_current_user)):
    database = await db.databases.find_one({"id": database_id, "user_id": current_user.id}, {"_id": 0})
    if not database:
        raise HTTPException(status_code=404, detail="Database not found")
    return database

@api_router.patch("/databases/{database_id}", response_model=Database)
async def update_database(database_id: str, db_data: DatabaseUpdate, current_user: User = Depends(get_current_user)):
    database = await db.databases.find_one({"id": database_id, "user_id": current_user.id})
    if not database:
        raise HTTPException(status_code=404, detail="Database not found")
    
    update_data = {k: v for k, v in db_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.databases.update_one({"id": database_id}, {"$set": update_data})
    
    updated_db = await db.databases.find_one({"id": database_id}, {"_id": 0})
    return updated_db

@api_router.delete("/databases/{database_id}")
async def delete_database(database_id: str, current_user: User = Depends(get_current_user)):
    database = await db.databases.find_one({"id": database_id, "user_id": current_user.id})
    if not database:
        raise HTTPException(status_code=404, detail="Database not found")
    
    # Delete all pages in the database
    await db.pages.delete_many({"database_id": database_id})
    
    # Delete the database
    await db.databases.delete_one({"id": database_id})
    
    return {"success": True}

@api_router.get("/databases/{database_id}/pages", response_model=List[Page])
async def get_database_pages(database_id: str, current_user: User = Depends(get_current_user)):
    database = await db.databases.find_one({"id": database_id, "user_id": current_user.id})
    if not database:
        raise HTTPException(status_code=404, detail="Database not found")
    
    pages = await db.pages.find({"database_id": database_id, "user_id": current_user.id}, {"_id": 0}).to_list(1000)
    return pages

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
