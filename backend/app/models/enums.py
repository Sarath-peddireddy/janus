import enum


class RoleEnum(str, enum.Enum):
    HR = "hr"
    EMPLOYEE = "employee"
    MANAGER = "manager"
    ADMIN = "admin"


class VisibilityEnum(str, enum.Enum):
    PUBLIC = "public"
    PRIVATE = "private"


class DocumentStatusEnum(str, enum.Enum):
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"
    DELETED = "deleted"
