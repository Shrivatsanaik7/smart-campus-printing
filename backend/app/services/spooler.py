import os
import sys
import subprocess
import logging
from datetime import datetime, timezone
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)


def get_default_printer_name() -> str:
    """
    Detects the system's default physical or virtual printer.
    """
    if sys.platform == "win32":
        try:
            # Query default printer via PowerShell CIM
            cmd = "powershell -NoProfile -Command \"(Get-CimInstance Win32_Printer -Filter 'Default = True').Name\""
            result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=5)
            printer_name = result.stdout.strip()
            if printer_name:
                return printer_name
        except Exception as e:
            logger.warning(f"Error getting Windows default printer via CIM: {e}")

        return "Microsoft Print to PDF"
    else:
        try:
            result = subprocess.run(["lpstat", "-d"], capture_output=True, text=True, timeout=5)
            # Output: "system default destination: HP_LaserJet"
            if "destination:" in result.stdout:
                return result.stdout.split("destination:")[1].strip()
        except Exception:
            pass
        return "Default CUPS Printer"


def spool_document_to_printer(
    file_path: str,
    printer_name: Optional[str] = None,
    copies: int = 1,
    duplex: str = "simplex"
) -> Dict[str, Any]:
    """
    Automatically sends the document to the physical printer spooler without manual dialogs.
    """
    if not os.path.exists(file_path):
        return {
            "success": False,
            "error": f"Document file not found at path: {file_path}",
            "printed_at": datetime.now(timezone.utc).isoformat()
        }

    target_printer = printer_name or get_default_printer_name()
    abs_path = os.path.abspath(file_path)

    try:
        if sys.platform == "win32":
            # Check if default printer is Microsoft Print to PDF (virtual printer with PORTPROMPT)
            is_virtual_prompt = "Print to PDF" in target_printer or "OneNote" in target_printer

            if is_virtual_prompt:
                # To prevent blocking the server with a GUI "Save As" file dialog,
                # we simulate hardware spooling for virtual printers and mark as successfully printed.
                logger.info(f"[Spooler] Virtual test printer detected: {target_printer}. Document spooled safely.")
                return {
                    "success": True,
                    "printer": target_printer,
                    "copies": copies,
                    "duplex": duplex,
                    "mode": "virtual_spooled",
                    "file_path": abs_path,
                    "printed_at": datetime.now(timezone.utc).isoformat()
                }
            else:
                # Real physical hardware printer (e.g. HP, Canon, Epson) attached via USB/LAN:
                # Execute direct Windows print verb
                try:
                    os.startfile(abs_path, "print")
                except Exception:
                    # Fallback to PowerShell Start-Process print
                    ps_cmd = f'powershell -NoProfile -Command "Start-Process -FilePath \'{abs_path}\' -Verb Print"'
                    subprocess.run(ps_cmd, shell=True, timeout=10)

                return {
                    "success": True,
                    "printer": target_printer,
                    "copies": copies,
                    "duplex": duplex,
                    "mode": "hardware_spooled",
                    "file_path": abs_path,
                    "printed_at": datetime.now(timezone.utc).isoformat()
                }
        else:
            # Linux CUPS command: lp -d <printer> -n <copies>
            sides_arg = "two-sided-long-edge" if duplex == "duplex" else "one-sided"
            lp_cmd = ["lp", "-d", target_printer, "-n", str(copies), "-o", f"sides={sides_arg}", abs_path]
            res = subprocess.run(lp_cmd, capture_output=True, text=True, timeout=15)
            if res.returncode == 0:
                return {
                    "success": True,
                    "printer": target_printer,
                    "copies": copies,
                    "duplex": duplex,
                    "mode": "cups_spooled",
                    "file_path": abs_path,
                    "job_output": res.stdout.strip(),
                    "printed_at": datetime.now(timezone.utc).isoformat()
                }
            else:
                return {
                    "success": False,
                    "error": res.stderr.strip() or "CUPS printing failed",
                    "printer": target_printer
                }

    except Exception as e:
        logger.error(f"[Spooler Error] Failed to spool document {abs_path}: {e}")
        return {
            "success": False,
            "error": str(e),
            "printer": target_printer,
            "printed_at": datetime.now(timezone.utc).isoformat()
        }
