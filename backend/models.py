import uuid
from sqlalchemy import Column, String, Text, ForeignKey, Table, Uuid, Boolean, LargeBinary, DateTime, func
from sqlalchemy.orm import relationship
from content import reading_minutes
from database import Base

post_tags = Table(
    'post_tags',
    Base.metadata,
    Column('post_id', Uuid, ForeignKey('posts.id'), primary_key=True),
    Column('tag_id', Uuid, ForeignKey('tags.id'), primary_key=True)
)

class User(Base):
    __tablename__ = 'users'
    
    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    username = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    google_id = Column(String, unique=True, nullable=False)
    
    posts = relationship('Post', back_populates='user')

class Tag(Base):
    __tablename__ = 'tags'
    
    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False, unique=True)
    
    posts = relationship('Post', secondary=post_tags, back_populates='tags')

class Post(Base):
    __tablename__ = 'posts'
    
    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    # Endereço permanente: definido na criação e mantido mesmo que o título mude
    slug = Column(String, unique=True, index=True, nullable=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    content = Column(String, nullable=False, default="")
    image = Column(Text, nullable=True, default="")
    date = Column(String, nullable=False)

    is_public = Column(Boolean, default=True)
    user_id = Column(Uuid, ForeignKey('users.id'), nullable=False)
    
    user = relationship('User', back_populates='posts')
    tags = relationship('Tag', secondary=post_tags, back_populates='posts')

    @property
    def reading_minutes(self) -> int:
        return reading_minutes(self.content)

    @classmethod
    def find(cls, db, ref: str):
        """Busca pelo slug ou, para links antigos, pelo id."""
        try:
            return db.get(cls, uuid.UUID(ref))
        except ValueError:
            return db.query(cls).filter(cls.slug == ref).first()

class Image(Base):
    __tablename__ = 'images'

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    content_type = Column(String, nullable=False)
    data = Column(LargeBinary, nullable=False)

    @property
    def url(self) -> str:
        return f"/images/{self.id}"

class Visit(Base):
    """Uma página aberta por um visitante."""
    __tablename__ = 'visits'

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    # Número aleatório guardado no navegador: não identifica a pessoa
    visitor_id = Column(Uuid, nullable=False)
    # Vazio nas outras páginas. Ao excluir um post, os acessos continuam no total do site
    post_id = Column(Uuid, ForeignKey('posts.id', ondelete='SET NULL'), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), index=True)

class Feedback(Base):
    __tablename__ = 'feedbacks'

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False, default="")
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), index=True)
    read_at = Column(DateTime(timezone=True), nullable=True)
    # "pending" (não tentou enviar ou não terminou), "sent" ou "failed"
    email_status = Column(String, nullable=False, default="pending")

class DictionaryItem(Base):
    __tablename__ = 'dictionary_items'
    
    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    term = Column(String, nullable=False, unique=True)
    definition = Column(String, nullable=False)
    letter = Column(String, nullable=False)
