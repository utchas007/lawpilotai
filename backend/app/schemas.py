from pydantic import BaseModel, Field


class HealthOut(BaseModel):
    status: str
    app: str


class ModuleWeekBase(BaseModel):
    week_number: int = 1
    title: str = Field(default='Week topic', max_length=180)
    status: str = Field(default='Not started', max_length=40)
    topic: str = Field(default='', max_length=240)


class ModuleWeekCreate(ModuleWeekBase):
    module_id: int


class ModuleWeekOut(ModuleWeekBase):
    id: int
    module_id: int

    class Config:
        from_attributes = True


class ModuleBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    university: str | None = Field(default=None, max_length=180)
    assessment: str | None = Field(default=None, max_length=180)
    weeks_total: int = 12
    weeks_completed: int = 0
    topics: list[str] = []


class ModuleCreate(ModuleBase):
    pass


class ModuleOut(ModuleBase):
    id: int
    weeks: list[ModuleWeekOut] = []

    class Config:
        from_attributes = True


class ChatMessageIn(BaseModel):
    content: str = Field(min_length=1)


class ChatMessageOut(BaseModel):
    id: int | None = None
    role: str
    content: str


class ChatReplyOut(BaseModel):
    reply: str


class ChatSessionCreate(BaseModel):
    title: str = 'New chat'
    module_id: int | None = None


class ChatSessionOut(BaseModel):
    id: int
    title: str
    module_id: int | None = None
    updated_at: str | None = None


class ChatSessionMessagesOut(BaseModel):
    session: ChatSessionOut
    messages: list[ChatMessageOut]


class UploadOut(BaseModel):
    filename: str
    saved_as: str


class ModuleUploadCreate(BaseModel):
    module_id: int
    week_number: int = 1
    upload_type: str = Field(default='reading', max_length=40)


class ModuleUploadOut(BaseModel):
    id: int
    module_id: int
    week_number: int
    upload_type: str
    original_filename: str
    saved_as: str

    class Config:
        from_attributes = True
