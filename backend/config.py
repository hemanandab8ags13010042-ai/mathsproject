import os


class Config:
    DB_BACKEND = os.getenv("STRUCTURAX_DB_BACKEND", "sqlite").lower()
    SQLITE_PATH = os.getenv(
        "STRUCTURAX_SQLITE_PATH",
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "structurax.db"),
    )

    MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "structurax")

    HOST = os.getenv("STRUCTURAX_HOST", "0.0.0.0")
    PORT = int(os.getenv("PORT", os.getenv("STRUCTURAX_PORT", "5000")))
    DEBUG = os.getenv("STRUCTURAX_DEBUG", "false").lower() == "true"
