import json
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from config import Config


DEFAULT_SETTINGS: Dict[str, Any] = {
    "units": "SI",
    "decimal_precision": 4,
    "show_exact_forms": True,
    "default_variable": "x",
    "animation_speed": 1.0,
    "auto_save_history": True,
    "default_structure": "msd",
    "author_name": "Civil Engineering Research Team",
    "institution": "Department of Civil Engineering — Theory of Equations II",
}


class Database:
    """Clean repository abstraction supporting SQLite (default) and MySQL."""

    def __init__(self, config: type = Config) -> None:
        self.config = config
        self.backend = config.DB_BACKEND
        self._init_schema()

    def _connect(self):
        if self.backend == "mysql":
            import mysql.connector  # type: ignore

            return mysql.connector.connect(
                host=self.config.MYSQL_HOST,
                port=self.config.MYSQL_PORT,
                user=self.config.MYSQL_USER,
                password=self.config.MYSQL_PASSWORD,
                database=self.config.MYSQL_DATABASE,
            )
        conn = sqlite3.connect(self.config.SQLITE_PATH)
        conn.row_factory = sqlite3.Row
        return conn

    def _placeholder(self) -> str:
        return "%s" if self.backend == "mysql" else "?"

    def _init_schema(self) -> None:
        conn = self._connect()
        try:
            cur = conn.cursor()
            if self.backend == "mysql":
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS simulations (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        title VARCHAR(255) NOT NULL,
                        module VARCHAR(64) NOT NULL,
                        structure_type VARCHAR(64) DEFAULT 'polynomial',
                        params_json LONGTEXT NOT NULL,
                        polynomial_coeffs_json LONGTEXT NOT NULL,
                        polynomial_display VARCHAR(255) NOT NULL,
                        degree INT NOT NULL,
                        real_root_count INT NOT NULL,
                        complex_root_count INT NOT NULL,
                        stability_status VARCHAR(64) DEFAULT 'N/A',
                        result_json LONGTEXT NOT NULL,
                        notes TEXT,
                        created_at VARCHAR(64) NOT NULL
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS settings (
                        setting_key VARCHAR(128) PRIMARY KEY,
                        value_json LONGTEXT NOT NULL,
                        updated_at VARCHAR(64) NOT NULL
                    )
                    """
                )
            else:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS simulations (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        title TEXT NOT NULL,
                        module TEXT NOT NULL,
                        structure_type TEXT DEFAULT 'polynomial',
                        params_json TEXT NOT NULL,
                        polynomial_coeffs_json TEXT NOT NULL,
                        polynomial_display TEXT NOT NULL,
                        degree INTEGER NOT NULL,
                        real_root_count INTEGER NOT NULL,
                        complex_root_count INTEGER NOT NULL,
                        stability_status TEXT DEFAULT 'N/A',
                        result_json TEXT NOT NULL,
                        notes TEXT DEFAULT '',
                        created_at TEXT NOT NULL
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS settings (
                        setting_key TEXT PRIMARY KEY,
                        value_json TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    )
                    """
                )
            conn.commit()
        finally:
            conn.close()

    def _row_to_dict(self, cur, row) -> Dict[str, Any]:
        if isinstance(row, sqlite3.Row):
            raw = dict(row)
        else:
            cols = [d[0] for d in cur.description]
            raw = dict(zip(cols, row))
        raw["params"] = json.loads(raw.pop("params_json") or "{}")
        raw["polynomial_coeffs"] = json.loads(raw.pop("polynomial_coeffs_json") or "[]")
        raw["result"] = json.loads(raw.pop("result_json") or "{}")
        return raw

    def count_simulations(self) -> int:
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("SELECT COUNT(*) FROM simulations")
            return int(cur.fetchone()[0])
        finally:
            conn.close()

    def save_simulation(
        self,
        title: str,
        module: str,
        structure_type: str,
        params: Dict[str, Any],
        polynomial_coeffs: List[Any],
        polynomial_display: str,
        degree: int,
        real_root_count: int,
        complex_root_count: int,
        stability_status: str,
        result: Dict[str, Any],
        notes: str = "",
    ) -> Dict[str, Any]:
        ph = self._placeholder()
        now = datetime.now(timezone.utc).isoformat()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"""
                INSERT INTO simulations (
                    title, module, structure_type, params_json, polynomial_coeffs_json,
                    polynomial_display, degree, real_root_count, complex_root_count,
                    stability_status, result_json, notes, created_at
                ) VALUES ({', '.join([ph] * 13)})
                """,
                (
                    title.strip()[:250] or "Untitled Simulation",
                    module,
                    structure_type,
                    json.dumps(params),
                    json.dumps(polynomial_coeffs),
                    polynomial_display,
                    int(degree),
                    int(real_root_count),
                    int(complex_root_count),
                    stability_status,
                    json.dumps(result),
                    notes or "",
                    now,
                ),
            )
            conn.commit()
            sim_id = cur.lastrowid
        finally:
            conn.close()
        saved = self.get_simulation(sim_id)
        assert saved is not None
        return saved

    def list_simulations(self, limit: int = 50, module: Optional[str] = None) -> List[Dict[str, Any]]:
        ph = self._placeholder()
        limit = max(1, min(int(limit), 200))
        conn = self._connect()
        try:
            cur = conn.cursor()
            if module:
                cur.execute(
                    f"SELECT * FROM simulations WHERE module = {ph} ORDER BY id DESC LIMIT {ph}",
                    (module, limit),
                )
            else:
                cur.execute(
                    f"SELECT * FROM simulations ORDER BY id DESC LIMIT {ph}",
                    (limit,),
                )
            rows = cur.fetchall()
            return [self._row_to_dict(cur, r) for r in rows]
        finally:
            conn.close()

    def get_simulation(self, sim_id: int) -> Optional[Dict[str, Any]]:
        ph = self._placeholder()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"SELECT * FROM simulations WHERE id = {ph}", (int(sim_id),))
            row = cur.fetchone()
            return self._row_to_dict(cur, row) if row else None
        finally:
            conn.close()

    def delete_simulation(self, sim_id: int) -> bool:
        ph = self._placeholder()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(f"DELETE FROM simulations WHERE id = {ph}", (int(sim_id),))
            conn.commit()
            return cur.rowcount > 0
        finally:
            conn.close()

    def clear_simulations(self) -> int:
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM simulations")
            conn.commit()
            return int(cur.rowcount)
        finally:
            conn.close()

    def get_stats(self) -> Dict[str, Any]:
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("SELECT COUNT(*) FROM simulations")
            total = int(cur.fetchone()[0])

            cur.execute(
                "SELECT stability_status, COUNT(*) FROM simulations GROUP BY stability_status"
            )
            stability_counts = {str(k): int(v) for k, v in cur.fetchall()}

            cur.execute("SELECT module, COUNT(*) FROM simulations GROUP BY module")
            module_counts = {str(k): int(v) for k, v in cur.fetchall()}

            cur.execute("SELECT * FROM simulations ORDER BY id DESC LIMIT 1")
            latest_row = cur.fetchone()
            latest = self._row_to_dict(cur, latest_row) if latest_row else None

            return {
                "total_simulations": total,
                "stability_counts": stability_counts,
                "module_counts": module_counts,
                "latest_simulation": latest,
                "database_backend": self.backend.upper(),
            }
        finally:
            conn.close()

    def get_settings(self) -> Dict[str, Any]:
        merged = dict(DEFAULT_SETTINGS)
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("SELECT setting_key, value_json FROM settings")
            for k, v in cur.fetchall():
                try:
                    merged[k] = json.loads(v)
                except Exception:
                    merged[k] = v
        finally:
            conn.close()
        return merged

    def save_settings(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        ph = self._placeholder()
        now = datetime.now(timezone.utc).isoformat()
        conn = self._connect()
        try:
            cur = conn.cursor()
            for key, value in updates.items():
                if key not in DEFAULT_SETTINGS:
                    continue
                val_json = json.dumps(value)
                if self.backend == "mysql":
                    cur.execute(
                        f"""
                        INSERT INTO settings (setting_key, value_json, updated_at)
                        VALUES ({ph}, {ph}, {ph})
                        ON DUPLICATE KEY UPDATE value_json = VALUES(value_json), updated_at = VALUES(updated_at)
                        """,
                        (key, val_json, now),
                    )
                else:
                    cur.execute(
                        f"""
                        INSERT INTO settings (setting_key, value_json, updated_at)
                        VALUES ({ph}, {ph}, {ph})
                        ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
                        """,
                        (key, val_json, now),
                    )
            conn.commit()
        finally:
            conn.close()
        return self.get_settings()
