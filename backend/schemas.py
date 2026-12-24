import datetime

from pydantic import BaseModel, ConfigDict, Field
from uuid import UUID
from typing import List

class TagBase(BaseModel):
    name: str

class TagCreate(TagBase):
    pass

class TagResponse(TagBase):
    id: UUID
    model_config = ConfigDict(from_attributes=True)


class DictionaryItemBase(BaseModel):
    term: str
    definition: str
    letter: str

class DictionaryItemCreate(DictionaryItemBase):
    pass

class DictionaryItemResponse(DictionaryItemBase):
    id: UUID
    model_config = ConfigDict(from_attributes=True)

class DictionaryPaginatedResponse(BaseModel):
    items: List[DictionaryItemResponse]
    total: int
    page: int
    size: int
    pages: int

class PostBase(BaseModel):
    title: str
    description: str
    image: str = ""
    date: str
    is_public: bool = True

class PostCreate(PostBase):
    content: str
    tag_ids: List[UUID] = []

class PostSummary(PostBase):
    """Post sem o texto, para as listagens."""
    id: UUID
    slug: str
    reading_minutes: int
    tags: List[TagResponse] = []

    model_config = ConfigDict(from_attributes=True)

class PostResponse(PostSummary):
    content: str

class UserBase(BaseModel):
    username: str
    email: str

class GoogleLoginRequest(BaseModel):
    token: str

class UserResponse(UserBase):
    id: UUID
    is_admin: bool = False
    model_config = ConfigDict(from_attributes=True)

class LoginResponse(BaseModel):
    user: UserResponse
    access_token: str

class FeedbackCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(default="", max_length=200)
    message: str = Field(..., min_length=1, max_length=2000)

class VisitCreate(BaseModel):
    visitor_id: UUID
    path: str = Field(..., max_length=500)

class PostVisits(BaseModel):
    id: UUID
    slug: str
    title: str
    visitors: int
    views: int

class VisitStats(BaseModel):
    since: datetime.date | None
    visitors: int
    views: int
    posts: List[PostVisits]
