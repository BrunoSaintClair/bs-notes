import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator
from uuid import UUID
from typing import List, Literal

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

    @field_validator("name", "email", "message", mode="before")
    @classmethod
    def remove_null_characters(cls, value):
        """O PostgreSQL não aceita o caractere nulo em textos."""
        return value.replace("\0", "") if isinstance(value, str) else value

class FeedbackResponse(BaseModel):
    id: UUID
    name: str
    email: str
    message: str
    created_at: datetime.datetime
    read_at: datetime.datetime | None
    email_status: Literal["pending", "sent", "failed"]
    model_config = ConfigDict(from_attributes=True)

class FeedbackPaginatedResponse(BaseModel):
    items: List[FeedbackResponse]
    # `total` segue o filtro. `unread` conta todos os não lidos
    total: int
    unread: int
    page: int
    size: int
    pages: int

class FeedbackUpdate(BaseModel):
    is_read: bool

class VisitCreate(BaseModel):
    visitor_id: UUID
    path: str = Field(..., max_length=500)

class PostVisits(BaseModel):
    id: UUID
    slug: str
    title: str
    visitors: int
    views: int

class DayVisits(BaseModel):
    day: datetime.date
    visitors: int
    views: int

class VisitStats(BaseModel):
    since: datetime.date | None
    visitors: int
    views: int
    # Um item por dia, inclusive os sem acesso. No máximo os últimos 90
    days: List[DayVisits]
    posts: List[PostVisits]
