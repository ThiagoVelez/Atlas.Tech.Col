"""
Servicio para procesamiento seguro y persistencia de solicitudes de contacto.
Almacena mensajes en almacenamiento local en disco, mantiene trazabilidad en logs
y gestiona el despacho de notificaciones vía correo electrónico (SMTP).
"""

import json
import logging
import os
import smtplib
import threading
import uuid
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Optional

from backend.core.config import settings
from backend.schemas.contact import ContactCreate, ContactResponse

logger = logging.getLogger("atlas.contact")

# Directorio de persistencia y archivos de registro
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
MESSAGES_FILE = DATA_DIR / "contact_messages.json"
LOG_FILE = DATA_DIR / "contact_messages.log"

# Bloqueo para sincronización de acceso concurrente a archivos (CWE-362)
_storage_lock = threading.Lock()


class ContactService:
    @staticmethod
    def _ensure_storage() -> None:
        """Garantiza la existencia del directorio de datos y el archivo JSON."""
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        if not MESSAGES_FILE.exists():
            with _storage_lock:
                if not MESSAGES_FILE.exists():
                    temp_file = MESSAGES_FILE.with_suffix(f".tmp.{uuid.uuid4().hex[:6]}")
                    with open(temp_file, "w", encoding="utf-8") as f:
                        json.dump([], f, ensure_ascii=False, indent=2)
                    os.replace(temp_file, MESSAGES_FILE)

    @staticmethod
    def _atomic_write_messages(messages: list) -> None:
        """Escribe mensajes en disco mediante un archivo temporal y reemplazo atómico con reintento Windows."""
        temp_file = MESSAGES_FILE.with_suffix(f".tmp.{uuid.uuid4().hex[:6]}")
        with open(temp_file, "w", encoding="utf-8") as f:
            json.dump(messages, f, ensure_ascii=False, indent=2)
            f.flush()
            os.fsync(f.fileno())

        # Reemplazo seguro tolerante a bloqueos transitorios de Windows (WinError 5)
        for attempt in range(5):
            try:
                os.replace(temp_file, MESSAGES_FILE)
                return
            except PermissionError:
                import time as _t
                _t.sleep(0.02)

        # Respaldo directo en caso de retención del handle por el indexador del SO
        try:
            with open(MESSAGES_FILE, "w", encoding="utf-8") as f:
                json.dump(messages, f, ensure_ascii=False, indent=2)
        finally:
            if temp_file.exists():
                try:
                    temp_file.unlink()
                except Exception:
                    pass

    @staticmethod
    def _save_message_to_disk(record: dict) -> None:
        """Almacena el mensaje en el archivo JSON local de forma atómica y segura."""
        ContactService._ensure_storage()
        with _storage_lock:
            try:
                with open(MESSAGES_FILE, "r", encoding="utf-8") as f:
                    messages = json.load(f)
                    if not isinstance(messages, list):
                        messages = []
            except Exception as e:
                logger.warning(f"Error al leer JSON de mensajes (se iniciará lista limpia si no existe): {e}")
                messages = []

            messages.append(record)
            ContactService._atomic_write_messages(messages)

    @staticmethod
    def _log_message_event(record: dict, notice: str) -> None:
        """Registra el evento de recepción en el log de auditoría."""
        ContactService._ensure_storage()
        log_line = (
            f"[{record['created_at']}] [{notice}] "
            f"Ticket: {record['ticket_id']} | "
            f"Remitente: {record['name']} <{record['email']}> | "
            f"Tel: {record['phone']} | "
            f"Asunto: {record['subject']} | "
            f"Destinatario: {record['destinatario']}\n"
        )
        try:
            with open(LOG_FILE, "a", encoding="utf-8") as f:
                f.write(log_line)
        except Exception as e:
            logger.warning(f"No se pudo escribir en contact_messages.log: {e}")

    @staticmethod
    def _dispatch_email(record: dict) -> bool:
        """
        Intenta despachar el mensaje por SMTP si las credenciales están configuradas.
        Si no están configuradas, registra en el log sin fallar la petición.
        """
        if not (settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD):
            ContactService._log_message_event(
                record,
                "REGISTRADO_LOCALMENTE (SMTP no configurado en entorno)"
            )
            logger.info(
                f"[CONTACTO] Mensaje {record['ticket_id']} registrado localmente. "
                f"Destinado a {settings.CONTACT_RECEIVER_EMAIL}."
            )
            return False

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = f"[Atlas Tech Col] Nuevo Contacto: {record['subject']} ({record['ticket_id']})"
            msg["From"] = settings.SMTP_USER
            msg["To"] = settings.CONTACT_RECEIVER_EMAIL
            msg["Reply-To"] = record["email"]

            text_content = (
                f"NUEVO MENSAJE DE CONTACTO - ATLAS TECH COL\n"
                f"===========================================\n"
                f"Ticket: {record['ticket_id']}\n"
                f"Fecha: {record['created_at']}\n"
                f"Nombre: {record['name']}\n"
                f"Correo: {record['email']}\n"
                f"Teléfono: {record['phone']}\n"
                f"Área de Interés: {record['subject']}\n\n"
                f"MENSAJE:\n{record['message']}\n"
            )

            html_content = f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                <div style="background-color: #059669; padding: 20px; color: white; text-align: center;">
                    <h2 style="margin: 0;">Atlas Tech Col - Solicitud de Contacto</h2>
                    <p style="margin: 5px 0 0 0; font-size: 14px;">Ticket: <strong>{record['ticket_id']}</strong></p>
                </div>
                <div style="padding: 24px; color: #334155;">
                    <p><strong>Remitente:</strong> {record['name']}</p>
                    <p><strong>Correo electrónico:</strong> <a href="mailto:{record['email']}">{record['email']}</a></p>
                    <p><strong>Teléfono / Celular:</strong> {record['phone']}</p>
                    <p><strong>Área de Interés:</strong> {record['subject']}</p>
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
                    <p><strong>Detalle del Requerimiento:</strong></p>
                    <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #cbd5e1; white-space: pre-wrap;">
                        {record['message']}
                    </div>
                </div>
                <div style="background-color: #f1f5f9; padding: 12px 24px; font-size: 12px; color: #64748b; text-align: center;">
                    Atlas Tech Col - La Unión, Valle del Cauca, Colombia
                </div>
            </div>
            """

            msg.attach(MIMEText(text_content, "plain", "utf-8"))
            msg.attach(MIMEText(html_content, "html", "utf-8"))

            # Compatibilidad con puerto SSL 465 o STARTTLS 587
            if settings.SMTP_PORT == 465:
                with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=12) as server:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=12) as server:
                    if settings.SMTP_USE_TLS:
                        server.starttls()
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                    server.send_message(msg)

            ContactService._log_message_event(record, "EMAIL_DESPACHADO_EXITOSAMENTE")
            logger.info(f"[CONTACTO] Email enviado exitosamente para ticket {record['ticket_id']}.")
            return True
        except Exception as e:
            logger.error(f"[CONTACTO] Error al despachar email vía SMTP ({record['ticket_id']}): {e}")
            ContactService._log_message_event(record, f"ERROR_SMTP ({e})")
            return False

    @staticmethod
    def test_smtp_connection() -> dict:
        """Verifica la conectividad y autenticación con el servidor SMTP."""
        if not (settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD):
            return {
                "configurado": False,
                "servidor": settings.SMTP_HOST or "No definido",
                "puerto": settings.SMTP_PORT,
                "usuario": settings.SMTP_USER or "No definido",
                "destinatario": settings.CONTACT_RECEIVER_EMAIL,
                "mensaje": "Las credenciales SMTP (SMTP_HOST, SMTP_USER, SMTP_PASSWORD) no están configuradas en .env.local."
            }

        try:
            if settings.SMTP_PORT == 465:
                with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            else:
                with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                    if settings.SMTP_USE_TLS:
                        server.starttls()
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            return {
                "configurado": True,
                "autenticado": True,
                "servidor": settings.SMTP_HOST,
                "puerto": settings.SMTP_PORT,
                "usuario": settings.SMTP_USER,
                "destinatario": settings.CONTACT_RECEIVER_EMAIL,
                "mensaje": "Conexión y autenticación SMTP exitosa. El servidor está listo para despachar correos institucionales."
            }
        except Exception as e:
            logger.error(f"[SMTP] Error en verificacion de conectividad: {e}")
            return {
                "configurado": True,
                "autenticado": False,
                "servidor": settings.SMTP_HOST,
                "puerto": settings.SMTP_PORT,
                "usuario": settings.SMTP_USER,
                "destinatario": settings.CONTACT_RECEIVER_EMAIL,
                "error": "Error de conexion o autenticacion con el servidor SMTP.",
                "mensaje": "No se pudo establecer conexion con el servidor SMTP. Verifique las credenciales y configuracion de red."
            }

    @staticmethod
    def process_message(data: ContactCreate) -> ContactResponse:
        """Registra el mensaje sanitizado, lo persiste en disco y gestiona la notificación."""
        ticket_id = f"ATLAS-{uuid.uuid4().hex[:8].upper()}"
        fecha_actual = datetime.now(timezone.utc).isoformat()

        record = {
            "ticket_id": ticket_id,
            "name": data.name,
            "email": data.email,
            "phone": data.phone if data.phone else "No proporcionado",
            "subject": data.subject,
            "message": data.message,
            "destinatario": settings.CONTACT_RECEIVER_EMAIL,
            "created_at": fecha_actual,
            "status": "recibido",
            "email_notificado": False
        }

        # 1. Guardar en disco permanentemente de forma atomica
        ContactService._save_message_to_disk(record)

        # 2. Despachar notificación por correo si hay configuración
        email_enviado = ContactService._dispatch_email(record)

        # 3. Si se envió por email, actualizar la bandera en disco bajo el bloqueo
        if email_enviado:
            record["email_notificado"] = True
            with _storage_lock:
                try:
                    with open(MESSAGES_FILE, "r", encoding="utf-8") as f:
                        messages = json.load(f)
                    for m in messages:
                        if m.get("ticket_id") == ticket_id:
                            m["email_notificado"] = True
                            break
                    ContactService._atomic_write_messages(messages)
                except Exception as e:
                    logger.warning(f"No se pudo actualizar estado de email en JSON: {e}")

        return ContactResponse(
            success=True,
            mensaje="Tu solicitud ha sido recibida y registrada con éxito. Nos comunicaremos contigo en breve.",
            ticket_id=ticket_id,
            email_destinatario=settings.CONTACT_RECEIVER_EMAIL,
            email_notificado=email_enviado,
            fecha=fecha_actual
        )

    @staticmethod
    def list_messages() -> list[dict]:
        """Obtiene la lista de mensajes registrados para consulta administrativa interna."""
        ContactService._ensure_storage()
        with _storage_lock:
            try:
                with open(MESSAGES_FILE, "r", encoding="utf-8") as f:
                    messages = json.load(f)
                    if isinstance(messages, list):
                        return sorted(messages, key=lambda x: x.get("created_at", ""), reverse=True)
                    return []
            except Exception:
                return []
            return []
